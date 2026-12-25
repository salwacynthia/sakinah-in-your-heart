import { Share2, Facebook, MessageCircle, Instagram, Copy } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { toast } from "@/hooks/use-toast";
import {
  appUrl,
  buildShareText,
  buildShortText,
  facebookShareUrl,
  whatsappShareUrl,
  type ShareableGuidance,
} from "@/lib/share";

const canNativeShare = () => typeof navigator !== "undefined" && typeof navigator.share === "function";

async function copy(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false; // blocked by permissions or an insecure context
  }
}

const item =
  "w-full flex items-center gap-2.5 px-3 py-2 text-sm text-foreground rounded-md hover:bg-muted transition-colors text-left";

const ShareMenu = ({ result }: { result: ShareableGuidance }) => {
  const url = appUrl();
  const full = buildShareText(result, url);
  const short = buildShortText(result, url);

  const openNew = (href: string) => window.open(href, "_blank", "noopener,noreferrer");

  const copyText = async () => {
    const ok = await copy(full);
    toast({ title: ok ? "Copied. Paste it anywhere." : "Could not copy. Select the text and copy it by hand.", variant: ok ? undefined : "destructive" });
    return ok;
  };

  // The phone's own share sheet lists Instagram, Messenger, WhatsApp and so on.
  const nativeShare = async () => {
    try {
      await navigator.share({ title: "Sakinah", text: full, url });
    } catch (e) {
      if ((e as DOMException)?.name !== "AbortError") await copyText(); // AbortError = user closed the sheet
    }
  };

  // Instagram has no web share link. On a phone we use the share sheet; on a computer we copy the text.
  const instagram = async () => {
    if (canNativeShare()) return nativeShare();
    const ok = await copy(full);
    toast({
      title: ok ? "Copied for Instagram" : "Could not copy",
      description: ok ? "Open Instagram and paste it into a post, story or message." : undefined,
      variant: ok ? undefined : "destructive",
    });
  };

  return (
    <Popover>
      <PopoverTrigger asChild>
        <button className="text-xs text-muted-foreground hover:text-foreground transition-colors flex items-center gap-1.5">
          <Share2 size={12} />
          Share
        </button>
      </PopoverTrigger>
      <PopoverContent className="w-56 p-1.5" align="center">
        {canNativeShare() && (
          <button className={item} onClick={nativeShare}>
            <Share2 size={16} className="text-primary" /> Share…
          </button>
        )}
        <button className={item} onClick={() => openNew(facebookShareUrl(url, short))}>
          <Facebook size={16} className="text-primary" /> Facebook
        </button>
        <button className={item} onClick={instagram}>
          <Instagram size={16} className="text-primary" /> Instagram
        </button>
        <button className={item} onClick={() => openNew(whatsappShareUrl(short))}>
          <MessageCircle size={16} className="text-primary" /> WhatsApp
        </button>
        <button className={item} onClick={copyText}>
          <Copy size={16} className="text-primary" /> Copy text
        </button>
      </PopoverContent>
    </Popover>
  );
};

export default ShareMenu;
