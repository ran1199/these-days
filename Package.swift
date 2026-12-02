// swift-tools-version:5.10
// ─────────────────────────────────────────────────────────────
// The "recipe" that tells Swift what to compile.
// Two programs live in this project:
//   • TheseDays     — the menu bar app itself (Winnie on the desktop)
//   • winnie-tools  — a small helper you run in Terminal to make
//                     placeholder clips and convert your real clips
// No third-party dependencies.
// ─────────────────────────────────────────────────────────────
import PackageDescription

let package = Package(
    name: "TheseDays",
    platforms: [.macOS(.v14)],          // macOS 14 Sonoma or later
    targets: [
        .executableTarget(name: "TheseDays", path: "Sources/TheseDays"),
        .executableTarget(name: "winnie-tools", path: "Sources/WinnieTools"),
    ]
)
