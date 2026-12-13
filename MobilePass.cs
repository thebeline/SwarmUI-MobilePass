using SwarmUI.Core;

namespace MobilePassExtension;

public class MobilePass : Extension
{
    public override void OnPreInit()
    {
        // Structural layer: loads for every theme, before the theme sheets (src/Pages/Shared/_Layout.cshtml:25-30).
        StyleSheetFiles.Add("Assets/mobile-layout.css");
        // Theme sheets are served as plain assets and linked only by the theme (docs/Making Extensions.md, Custom Themes).
        OtherAssets.Add("Assets/calm-dark.css");
        // Inert unless the Calm Dark stylesheet is applied.
        ScriptFiles.Add("Assets/calm-dark.js");
    }

    public override void OnInit()
    {
        // Must run after WebServer.PreInit, which clears the theme list (src/Core/Program.cs:321-323, src/Core/WebServer.cs:111-113).
        Program.Web.RegisterTheme(new("calm_dark", "Calm Dark", ["css/themes/modern.css", "css/themes/modern_dark.css", $"ExtensionFile/{ExtensionName}/Assets/calm-dark.css"], true));
    }
}
