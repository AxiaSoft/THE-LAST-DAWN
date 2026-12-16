// The menu cue is deliberately absent from every gameplay selection.
export const tracks = {
  commander: "command-theme.mp3",
  roya: "garden-theme.mp3",
  menu: "sealed-envelope.mp3",
  roof: "last-light.mp3",
  street: "empty-route.mp3",
  alarm: "first-siren.mp3",
  exchange: "blackout.mp3",
  battle: "switchboard.mp3",
  children: "paper-wheels.mp3",
  loss: "house-key.mp3",
  choice: "last-stop.mp3",
  reunion: "open-register.mp3",
  absence: "vacant-seat.mp3",
  distance: "eastbound.mp3",
};
export const endingCue = (k) =>
  ({ truth: "reunion", fall: "loss", deal: "absence", sacrifice: "distance" })[
    k
  ] || "loss";
export function chapterCue(s) {
  switch (s.chapter) {
    case 0:
      return s.step >= 2 ? "alarm" : "roof";
    case 1:
      return "street";
    case 2:
      return s.step === 1 ? "battle" : s.step > 1 ? "street" : "exchange";
    case 3:
      return "children";
    case 4:
      return "choice";
    case 5:
      return endingCue(s.decision);
    default:
      return "roof";
  }
}
export function dialogueCue(id) {
  return (
    {
      nika: "children",
      supplies: "street",
      archive: "loss",
      station: "children",
      decision: "commander",
      avenue: "loss",
      radio: "children",
      reunion: "loss",

      letter: "loss",
    }[id] || "roof"
  );
}
