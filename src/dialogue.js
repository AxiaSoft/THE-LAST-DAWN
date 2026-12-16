import lines from "./dawn-lines.json";
export const line = (k) => {
  let [role, fa, en] = lines["dawn-" + k];
  return { id: "dawn-" + k, role, fa, en };
};
export const evidence = ["doll", "photo", "manifest", "carbon"];
export const complete = (s) => evidence.every((k) => s.memories?.includes(k));
export const outcome = (s) =>
  ["fall", "deal", "sacrifice", "truth"].includes(s.decision) &&
  (s.decision !== "truth" || complete(s))
    ? s.decision
    : "fall";
export function dialogue(id, s) {
  const option = (k, ans, act) => ({
    ...line(k),
    answer: line(ans),
    effect: act,
  });
  let key, choices;
  switch (id) {
    case "nika":
      key = "doll";
      choices = [
        option("look", "sleeve", () => (s.bond = "promise")),
        option("stay", "seat", () => (s.bond = "company")),
      ];
      break;
    case "supplies":
      key = "food";
      choices = [
        option("med", "trust", () => (s.medicine = "sami")),
        option("reserve", "care", () => (s.medicine = "pack")),
      ];
      break;
    case "archive":
      key = "file";
      choices = [
        option("keep", "confess", () => (s.trust = 1)),
        option("copy", "name", () => (s.trust = 0)),
      ];
      break;
    case "station":
      key = "platform";
      choices = [
        option("promise", "ok", () => (s.promise = "platform")),
        option("honest", "small", () => (s.promise = "truth")),
      ];
      break;
    case "decision":
      key = "offer";
      choices = [
        "fall",
        ...(s.trust || s.promise === "truth" || s.memories?.includes("carbon")
          ? ["deal"]
          : []),
        ...(s.promise === "platform" || s.memories?.includes("manifest")
          ? ["sacrifice"]
          : []),
        ...(complete(s) ? ["truth"] : []),
      ].map((k) => option(k, k + "r", () => (s.decision = k)));
      break;
    default:
      throw Error("unknown conversation " + id);
  }
  return { ...line(key), choices };
}
