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
        // modern_dark.css is deliberately not listed: calm-dark.css defines all of its variables, and a path list that
        // contains Modern Dark's would stop a live switch back to Modern Dark from unloading Calm Dark
        // (src/wwwroot/js/genpage/helpers/settings_editor.js:167-171).
        // The ID is extension-prefixed so it cannot collide with a core or third-party theme (WebServer.cs:99-102 throws on duplicates).
        Program.Web.RegisterTheme(new("mobilepass_calm_dark", "Calm Dark", ["css/themes/modern.css", $"ExtensionFile/{ExtensionName}/Assets/calm-dark.css"], true));
    }
}
