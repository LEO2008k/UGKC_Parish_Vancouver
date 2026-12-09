// swift-tools-version: 5.9
import PackageDescription

let package = Package(
    name: "UGCCVancouver",
    platforms: [
        .iOS(.v17),
        .macOS(.v14)
    ],
    products: [
        .library(name: "UGCCVancouverCore", targets: ["UGCCVancouverCore"])
    ],
    targets: [
        .target(
            name: "UGCCVancouverCore",
            path: "UGCCVancouver",
            exclude: ["UGCCVancouverApp.swift"]
        )
    ]
)
