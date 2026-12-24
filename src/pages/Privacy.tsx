import { Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { LEGAL, legalConfigured } from "@/legal";

const Privacy = () => (
  <div className="min-h-screen bg-background px-4 py-8">
    <div className="max-w-xl mx-auto text-sm text-foreground leading-relaxed space-y-4">
      <Link to="/" className="text-xs text-muted-foreground hover:text-foreground flex items-center gap-1 mb-4">
        <ArrowLeft size={12} /> Back
      </Link>
      <h1 className="text-2xl font-light">Privacy</h1>
      <p>
        Sakinah is built to collect as little as possible. This page explains what happens to what you write.
      </p>

      <h2 className="text-base font-medium pt-2">What you write</h2>
      <p>
        When you tap "Find Peace", your message is sent to our server and passed to an AI service (Anthropic)
        to write your reflection. We do not store your message or the reflection on our servers.
        Your diary is kept only in this browser, on your device. Clearing your browser data deletes it.
      </p>

      <h2 className="text-base font-medium pt-2">What we do store</h2>
      <p>
        To limit daily use, each visitor gets an anonymous guest account (a random ID, no name or email).
        We count your reflections per day against that ID, and against a one-way hash of your IP address that
        changes every day. The raw IP address is not stored.
      </p>

      <h2 className="text-base font-medium pt-2">Cookies and tracking</h2>
      <p>
        We use no advertising or analytics cookies. The guest session and your diary are saved in your browser's
        local storage, which this site needs to work.
      </p>

      <h2 className="text-base font-medium pt-2">Where data is processed</h2>
      <p>
        The backend runs in the EU (Ireland). Your message is processed by Anthropic to generate the reflection;
        see Anthropic's privacy policy for how they handle API data.
      </p>

      <h2 className="text-base font-medium pt-2">A note on the content</h2>
      <p>
        Reflections are written by an AI. Verses and hadith can be quoted wrongly, so please check them against a
        trusted source or ask a scholar. Sakinah is not a replacement for professional help. If you are in crisis
        or thinking of harming yourself, please contact local emergency services or a crisis line right away.
      </p>

      {legalConfigured && (
        <>
          <h2 className="text-base font-medium pt-2">Contact</h2>
          <p>Questions or deletion requests: <a className="text-primary" href={`mailto:${LEGAL.email}`}>{LEGAL.email}</a></p>
        </>
      )}
    </div>
  </div>
);

export default Privacy;
