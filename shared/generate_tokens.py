#!/usr/bin/env python3
"""Generate platform-native design tokens (CSS, SwiftUI, Jetpack Compose) from shared/design-tokens.json."""

from __future__ import annotations

import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
TOKENS_PATH = ROOT / "shared" / "design-tokens.json"


def hex_to_rgb_floats(hex_color: str) -> tuple[float, float, float]:
    h = hex_color.lstrip("#")
    return tuple(round(int(h[i : i + 2], 16) / 255.0, 4) for i in (0, 2, 4))


def hex_to_kotlin_argb(hex_color: str) -> str:
    return f"0xFF{hex_color.lstrip('#').upper()}"


def flatten_colors(colors: dict) -> list[tuple[str, str]]:
    items: list[tuple[str, str]] = []
    for group, mapping in colors.items():
        for name, val in mapping.items():
            items.append((f"{group}-{name}", val))
    return items


def to_camel(group: str, name: str) -> str:
    return f"{group}{name[0].upper()}{name[1:]}"


def generate_css(tokens: dict) -> str:
    lines = [
        "/* Auto-generated from shared/design-tokens.json — DO NOT EDIT MANUALLY */",
        ":root {",
    ]
    for group, mapping in tokens["color"].items():
        for name, val in mapping.items():
            kebab = "".join(f"-{c.lower()}" if c.isupper() else c for c in name)
            lines.append(f"  --color-{group}-{kebab}: {val};")
    for k, v in tokens["radius"].items():
        lines.append(f"  --radius-{k}: {v}px;")
    for k, v in tokens["spacing"].items():
        lines.append(f"  --space-{k}: {v}px;")
    lines.append(f"  --font-display: {tokens['typography']['displayFont']};")
    lines.append(f"  --font-body: {tokens['typography']['bodyFont']};")
    lines.append("}")
    lines.append("")
    return "\n".join(lines)


def generate_swift(tokens: dict) -> str:
    lines = [
        "// Auto-generated from shared/design-tokens.json — DO NOT EDIT MANUALLY",
        "import SwiftUI",
        "",
        "public enum ParishColors {",
    ]
    for group, mapping in tokens["color"].items():
        for name, val in mapping.items():
            r, g, b = hex_to_rgb_floats(val)
            prop = to_camel(group, name)
            lines.append(
                f"    public static let {prop} = Color(red: {r}, green: {g}, blue: {b}) // {val}"
            )
    lines.extend(
        [
            "}",
            "",
            "public enum ParishSpacing {",
        ]
    )
    for k, v in tokens["spacing"].items():
        lines.append(f"    public static let {k}: CGFloat = {v}")
    lines.extend(
        [
            "}",
            "",
            "public enum ParishRadius {",
        ]
    )
    for k, v in tokens["radius"].items():
        lines.append(f"    public static let {k}: CGFloat = {v}")
    lines.append("}")
    lines.append("")
    return "\n".join(lines)


def generate_kotlin(tokens: dict) -> str:
    lines = [
        "// Auto-generated from shared/design-tokens.json — DO NOT EDIT MANUALLY",
        "package ca.ugcc.vancouver.theme",
        "",
        "import androidx.compose.material3.MaterialTheme",
        "import androidx.compose.material3.darkColorScheme",
        "import androidx.compose.material3.lightColorScheme",
        "import androidx.compose.runtime.Composable",
        "import androidx.compose.ui.graphics.Color",
        "import androidx.compose.ui.unit.dp",
        "",
        "object ParishColors {",
    ]
    for group, mapping in tokens["color"].items():
        for name, val in mapping.items():
            prop = to_camel(group, name)
            prop = prop[0].upper() + prop[1:]
            lines.append(f"    val {prop} = Color({hex_to_kotlin_argb(val)}) // {val}")
    lines.extend(
        [
            "}",
            "",
            "object ParishSpacing {",
        ]
    )
    for k, v in tokens["spacing"].items():
        lines.append(f"    val {k.capitalize()} = {v}.dp")
    lines.extend(
        [
            "}",
            "",
            "object ParishRadius {",
        ]
    )
    for k, v in tokens["radius"].items():
        lines.append(f"    val {k.capitalize()} = {v}.dp")
    lines.extend(
        [
            "}",
            "",
            "private val LightColors = lightColorScheme(",
            "    primary = ParishColors.BrandPrimary,",
            "    onPrimary = ParishColors.TextOnPrimary,",
            "    secondary = ParishColors.BrandAccent,",
            "    onSecondary = ParishColors.TextOnAccent,",
            "    background = ParishColors.SurfaceBackground,",
            "    onBackground = ParishColors.TextPrimary,",
            "    surface = ParishColors.SurfaceCard,",
            "    onSurface = ParishColors.TextPrimary,",
            "    outline = ParishColors.SurfaceBorder,",
            "    error = ParishColors.SemanticLive",
            ")",
            "",
            "private val DarkColors = darkColorScheme(",
            "    primary = ParishColors.BrandAccent,",
            "    onPrimary = ParishColors.BrandPrimaryDark,",
            "    secondary = ParishColors.BrandPrimaryLight,",
            "    onSecondary = ParishColors.TextOnPrimary,",
            "    background = ParishColors.SurfaceDarkBackground,",
            "    onBackground = ParishColors.TextDarkPrimary,",
            "    surface = ParishColors.SurfaceDarkCard,",
            "    onSurface = ParishColors.TextDarkPrimary,",
            "    outline = ParishColors.SurfaceDarkBorder,",
            "    error = ParishColors.SemanticLive",
            ")",
            "",
            "@Composable",
            "fun UGCCParishTheme(",
            "    darkTheme: Boolean = false,",
            "    content: @Composable () -> Unit",
            ") {",
            "    MaterialTheme(",
            "        colorScheme = if (darkTheme) DarkColors else LightColors,",
            "        content = content",
            "    )",
            "}",
            "",
        ]
    )
    return "\n".join(lines)


def main() -> None:
    tokens = json.loads(TOKENS_PATH.read_text(encoding="utf-8"))

    targets = {
        ROOT / "web" / "src" / "styles" / "tokens.css": generate_css(tokens),
        ROOT / "docs" / "tokens.css": generate_css(tokens),
        ROOT / "ios" / "UGCCVancouver" / "Theme" / "Colors.swift": generate_swift(tokens),
        ROOT / "android" / "app" / "src" / "main" / "java" / "ca" / "ugcc" / "vancouver" / "theme" / "Theme.kt": generate_kotlin(tokens),
    }

    for path, content in targets.items():
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(content, encoding="utf-8")
        print(f"Generated {path.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
