using SwarmUI.Core;

namespace MobilePassExtension;

public class MobilePass : Extension
{
    public override void OnPreInit()
    {
        StyleSheetFiles.Add("Assets/mobile-layout.css");
    }
}
