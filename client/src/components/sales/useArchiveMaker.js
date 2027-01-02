// Maker-valet finns i URL:en så att det följer med mellan lagring och konvent.
import { useSearchParams } from "react-router-dom";
import { makers } from "./salesUtils";

export default function useArchiveMaker() {
  const [params, setParams] = useSearchParams();
  const selected = params.get("maker");
  const maker = makers.includes(selected) ? selected : "";

  function setMaker(value) {
    setParams(
      (previous) => {
        const next = new URLSearchParams(previous);
        if (makers.includes(value)) next.set("maker", value);
        else next.delete("maker");
        return next;
      },
      { replace: true },
    );
  }

  return {
    maker,
    setMaker,
    makerQuery: maker ? "?maker=" + encodeURIComponent(maker) : "",
  };
}
