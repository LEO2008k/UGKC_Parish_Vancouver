// Auto-generated from shared/design-tokens.json — DO NOT EDIT MANUALLY
package ca.ugcc.vancouver.theme

import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.dp

object ParishColors {
    val BrandPrimary = Color(0xFF132C52) // #132C52
    val BrandPrimaryDark = Color(0xFF0B1D38) // #0B1D38
    val BrandPrimaryLight = Color(0xFF24477A) // #24477A
    val BrandAccent = Color(0xFFC89B3C) // #C89B3C
    val BrandAccentLight = Color(0xFFE3C275) // #E3C275
    val BrandAccentMuted = Color(0xFFF5ECD4) // #F5ECD4
    val SurfaceBackground = Color(0xFFFAF8F4) // #FAF8F4
    val SurfaceCard = Color(0xFFFFFFFF) // #FFFFFF
    val SurfaceElevated = Color(0xFFF2EDE3) // #F2EDE3
    val SurfaceBorder = Color(0xFFE5DEC9) // #E5DEC9
    val SurfaceDarkBackground = Color(0xFF0E1726) // #0E1726
    val SurfaceDarkCard = Color(0xFF162238) // #162238
    val SurfaceDarkBorder = Color(0xFF253654) // #253654
    val TextPrimary = Color(0xFF182230) // #182230
    val TextSecondary = Color(0xFF4E5B6E) // #4E5B6E
    val TextMuted = Color(0xFF7A8699) // #7A8699
    val TextOnPrimary = Color(0xFFFFFFFF) // #FFFFFF
    val TextOnAccent = Color(0xFF132C52) // #132C52
    val TextDarkPrimary = Color(0xFFF5F3EE) // #F5F3EE
    val TextDarkSecondary = Color(0xFFB3BFD0) // #B3BFD0
    val SemanticLive = Color(0xFFC62828) // #C62828
    val SemanticSuccess = Color(0xFF1E7B4E) // #1E7B4E
    val SemanticWarning = Color(0xFFB7791F) // #B7791F
    val SemanticFastStrict = Color(0xFF7A2E6E) // #7A2E6E
    val SemanticFastNoMeat = Color(0xFF2E6F7A) // #2E6F7A
}

object ParishSpacing {
    val Xs = 4.dp
    val Sm = 8.dp
    val Md = 16.dp
    val Lg = 24.dp
    val Xl = 32.dp
}

object ParishRadius {
    val Sm = 8.dp
    val Md = 14.dp
    val Lg = 20.dp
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
