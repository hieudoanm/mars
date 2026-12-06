use crate::error::RuntimeError;
use crate::execution::configured_command;
use crate::output::BinaryOutput;
use std::{
    collections::BTreeMap,
    fs,
    path::{Path, PathBuf},
    process::Stdio,
    sync::atomic::AtomicBool,
    time::Duration,
};

/// Shared cargo target directory so dependency builds are reused across
/// notebook sessions instead of being recompiled per session. Honors
/// `CARGO_TARGET_DIR`; otherwise defaults to a per-boot temp directory.
pub fn cargo_target_dir() -> PathBuf {
    std::env::var_os("CARGO_TARGET_DIR")
        .map(PathBuf::from)
        .unwrap_or_else(|| std::env::temp_dir().join("mars-target"))
}

/// Unique binary name per session workdir. Sessions share the cargo target
/// directory, so each needs a distinct binary to avoid concurrent sessions
/// overwriting each other's output.
pub fn session_bin_name(workdir: &Path) -> String {
    workdir
        .file_name()
        .and_then(|name| name.to_str())
        .map(|name| format!("mars-session-{}", name.trim_start_matches("mars-runtime-")))
        .unwrap_or_else(|| "mars-session".to_owned())
}

pub struct CompileOptions<'a> {
    pub dependencies: &'a BTreeMap<String, String>,
    pub cargo_lock: Option<&'a str>,
    pub offline: bool,
    pub locked: bool,
    pub timeout: Option<Duration>,
    pub cancellation: &'a AtomicBool,
}

pub fn compile_command(
    workdir: &Path,
    source_path: &Path,
    binary_path: &Path,
    dependencies: &BTreeMap<String, String>,
    cargo_lock: Option<&str>,
    offline: bool,
    locked: bool,
) -> Result<(String, Vec<String>), RuntimeError> {
    if dependencies.is_empty() {
        return Ok((
            "rustc".to_owned(),
            vec![
                "--edition=2024".to_owned(),
                "--error-format=json".to_owned(),
                source_path.to_string_lossy().into_owned(),
                "-o".to_owned(),
                binary_path.to_string_lossy().into_owned(),
            ],
        ));
    }

    let source_directory = workdir.join("src");
    fs::create_dir_all(&source_directory).map_err(|source| RuntimeError::Io {
        path: source_directory.clone(),
        source,
    })?;
    let bin_name = session_bin_name(workdir);
    fs::write(
        workdir.join("Cargo.toml"),
        cargo_manifest_named(dependencies, &bin_name),
    )
    .map_err(|source| RuntimeError::Io {
        path: workdir.join("Cargo.toml"),
        source,
    })?;
    if let Some(lock) = cargo_lock {
        fs::write(workdir.join("Cargo.lock"), lock).map_err(|source| RuntimeError::Io {
            path: workdir.join("Cargo.lock"),
            source,
        })?;
    }
    fs::copy(source_path, source_directory.join("main.rs")).map_err(|source| RuntimeError::Io {
        path: source_directory.join("main.rs"),
        source,
    })?;
    let mut args = vec![
        "build".to_owned(),
        "--manifest-path".to_owned(),
        workdir.join("Cargo.toml").to_string_lossy().into_owned(),
        "--target-dir".to_owned(),
        cargo_target_dir().to_string_lossy().into_owned(),
    ];
    if offline {
        args.push("--offline".to_owned());
    }
    if locked {
        args.push("--locked".to_owned());
    }
    Ok(("cargo".to_owned(), args))
}

pub fn compile_program(
    workdir: &Path,
    source_path: &Path,
    binary_path: &Path,
    program: String,
    options: &CompileOptions<'_>,
) -> Result<BinaryOutput, RuntimeError> {
    fs::write(source_path, program).map_err(|source| RuntimeError::Io {
        path: source_path.to_path_buf(),
        source,
    })?;
    let (compiler, compiler_args) = compile_command(
        workdir,
        source_path,
        binary_path,
        options.dependencies,
        options.cargo_lock,
        options.offline,
        options.locked,
    )?;
    let child = configured_command(compiler)
        .args(compiler_args)
        .stdout(Stdio::piped())
        .stderr(Stdio::piped())
        .spawn()
        .map_err(RuntimeError::CompilerUnavailable)?;
    crate::execution::run_child(child, options.timeout, options.cancellation)
}

pub use crate::diagnostics::format_compiler_diagnostics;
pub use crate::manifest::{cargo_manifest, cargo_manifest_named, validate_dependencies};
