import { Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { LEGAL, legalConfigured } from "@/legal";

const Impressum = () => (
  <div className="min-h-screen bg-background px-4 py-8">
    <div className="max-w-xl mx-auto text-sm text-foreground leading-relaxed">
      <Link to="/" className="text-xs text-muted-foreground hover:text-foreground flex items-center gap-1 mb-8">
        <ArrowLeft size={12} /> Back
      </Link>
      <h1 className="text-2xl font-light mb-4">Impressum</h1>
      {legalConfigured ? (
        <div className="space-y-3">
          <p>Provider of this website:</p>
          <p className="whitespace-pre-line">{LEGAL.name}{"\n"}{LEGAL.address}</p>
          <p>Contact: <a className="text-primary" href={`mailto:${LEGAL.email}`}>{LEGAL.email}</a></p>
        </div>
      ) : (
        <p className="text-muted-foreground">Not configured yet.</p>
      )}
    </div>
  </div>
);

export default Impressum;
