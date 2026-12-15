using Newtonsoft.Json.Linq;
using SwarmUI.Accounts;
using SwarmUI.Core;
using SwarmUI.WebAPI;

namespace MobilePassExtension;

public class MobilePass : Extension
{
    /// <summary>Namespace for Mobile Pass data in each user's generic data store.</summary>
    private const string DataName = "mobilepass";

    /// <summary>Key for the user's phone bottom navigation preference.</summary>
    private const string BottomNavKey = "bottom_navigation";

    public override void OnPreInit()
    {
        // Structural layer: loads for every theme, before the theme sheets (src/Pages/Shared/_Layout.cshtml:25-30).
        StyleSheetFiles.Add("Assets/mobile-layout.css");
        StyleSheetFiles.Add("Assets/bottom-nav.css");
        ScriptFiles.Add("Assets/bottom-nav.js");
        // Theme sheets are served as plain assets and linked only by the theme (docs/Making Extensions.md, Custom Themes).
        OtherAssets.Add("Assets/calm-dark.css");
        // Inert unless the Calm Dark stylesheet is applied.
        ScriptFiles.Add("Assets/calm-dark.js");
    }

    public override void OnInit()
    {
        // Follow core's own settings permissions (src/WebAPI/BasicAPIFeatures.cs:42-43).
        API.RegisterAPICall(MobilePassGetBottomNav, false, Permissions.ReadUserSettings);
        API.RegisterAPICall(MobilePassSetBottomNav, true, Permissions.EditUserSettings);
        // Must run after WebServer.PreInit, which clears the theme list (src/Core/Program.cs:321-323, src/Core/WebServer.cs:111-113).
        // modern_dark.css is deliberately not listed: calm-dark.css defines all of its variables, and a path list that
        // contains Modern Dark's would stop a live switch back to Modern Dark from unloading Calm Dark
        // (src/wwwroot/js/genpage/helpers/settings_editor.js:167-171).
        // The ID is extension-prefixed so it cannot collide with a core or third-party theme (WebServer.cs:99-102 throws on duplicates).
        Program.Web.RegisterTheme(new("mobilepass_calm_dark", "Calm Dark", ["css/themes/modern.css", $"ExtensionFile/{ExtensionName}/Assets/calm-dark.css"], true));
    }

    /// <summary>Reads the calling user's preference; only an explicitly stored "never" opts out.</summary>
    public static Task<JObject> MobilePassGetBottomNav(Session session)
    {
        string mode = session.User.GetGenericData(DataName, BottomNavKey);
        return Task.FromResult(new JObject() { ["mode"] = mode == "never" ? "never" : "auto" });
    }

    /// <summary>Saves the calling user's phone bottom navigation preference.</summary>
    public static Task<JObject> MobilePassSetBottomNav(Session session, string mode)
    {
        if (mode != "auto" && mode != "never")
        {
            return Task.FromResult(new JObject() { ["error"] = "Bottom navigation must be auto or never." });
        }
        // SaveGenericData is a no-op in these cases (src/Accounts/User.cs:155-169).
        if (Program.NoPersist || !session.User.MayCreateSessions)
        {
            return Task.FromResult(new JObject() { ["error"] = "Bottom navigation settings cannot be saved for this session." });
        }
        session.User.SaveGenericData(DataName, BottomNavKey, mode);
        return Task.FromResult(new JObject() { ["mode"] = mode });
    }
}
