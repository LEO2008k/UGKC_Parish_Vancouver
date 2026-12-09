// Auto-generated from shared/design-tokens.json — DO NOT EDIT MANUALLY
package ca.ugcc.vancouver.theme

import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.dp

object ParishColors {
    val BrandPrimary = Color(0xFF2B5672) // #2B5672
    val BrandPrimaryDark = Color(0xFF1B394D) // #1B394D
    val BrandPrimaryLight = Color(0xFF3E6F8E) // #3E6F8E
    val BrandAccent = Color(0xFFB8924A) // #B8924A
    val BrandAccentLight = Color(0xFFD4B475) // #D4B475
    val BrandAccentMuted = Color(0xFFF3ECD9) // #F3ECD9
    val SurfaceBackground = Color(0xFFF7F5EE) // #F7F5EE
    val SurfaceCard = Color(0xFFFFFFFF) // #FFFFFF
    val SurfaceElevated = Color(0xFFEFECE2) // #EFECE2
    val SurfaceBorder = Color(0xFFDDD8CB) // #DDD8CB
    val SurfaceDarkBackground = Color(0xFF14222D) // #14222D
    val SurfaceDarkCard = Color(0xFF1C2E3C) // #1C2E3C
    val SurfaceDarkBorder = Color(0xFF2D4658) // #2D4658
    val TextPrimary = Color(0xFF202020) // #202020
    val TextSecondary = Color(0xFF616057) // #616057
    val TextMuted = Color(0xFF8F8F8F) // #8F8F8F
    val TextOnPrimary = Color(0xFFFFFFFF) // #FFFFFF
    val TextOnAccent = Color(0xFF1B394D) // #1B394D
    val TextDarkPrimary = Color(0xFFF7F5EE) // #F7F5EE
    val TextDarkSecondary = Color(0xFFC4CFD6) // #C4CFD6
    val SemanticLive = Color(0xFFC83232) // #C83232
    val SemanticSuccess = Color(0xFF246B4A) // #246B4A
    val SemanticWarning = Color(0xFFB57B24) // #B57B24
    val SemanticFastStrict = Color(0xFF6E3562) // #6E3562
    val SemanticFastNoMeat = Color(0xFF2B5672) // #2B5672
}

object ParishSpacing {
    val Xs = 4.dp
    val Sm = 8.dp
    val Md = 16.dp
    val Lg = 24.dp
    val Xl = 32.dp
}

object ParishRadius {
    val Sm = 4.dp
    val Md = 10.dp
    val Lg = 16.dp
    val Pill = 999.dp
}

private val LightColors = lightColorScheme(
    primary = ParishColors.BrandPrimary,
    onPrimary = ParishColors.TextOnPrimary,
    secondary = ParishColors.BrandAccent,
    onSecondary = ParishColors.TextOnAccent,
    background = ParishColors.SurfaceBackground,
    onBackground = ParishColors.TextPrimary,
    surface = ParishColors.SurfaceCard,
    onSurface = ParishColors.TextPrimary,
    outline = ParishColors.SurfaceBorder,
    error = ParishColors.SemanticLive
)

private val DarkColors = darkColorScheme(
    primary = ParishColors.BrandAccent,
    onPrimary = ParishColors.BrandPrimaryDark,
    secondary = ParishColors.BrandPrimaryLight,
    onSecondary = ParishColors.TextOnPrimary,
    background = ParishColors.SurfaceDarkBackground,
    onBackground = ParishColors.TextDarkPrimary,
    surface = ParishColors.SurfaceDarkCard,
    onSurface = ParishColors.TextDarkPrimary,
    outline = ParishColors.SurfaceDarkBorder,
    error = ParishColors.SemanticLive
)

@Composable
fun UGCCParishTheme(
    darkTheme: Boolean = false,
    content: @Composable () -> Unit
) {
    MaterialTheme(
        colorScheme = if (darkTheme) DarkColors else LightColors,
        content = content
    )
}
