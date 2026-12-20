const PROMISES = [
  {
    title: "Free delivery over $500",
    body: "Two-person delivery to the room of your choice, packaging taken away.",
  },
  {
    title: "30-night trial",
    body: "Live with a piece first. If it isn't right, we collect it from your door.",
  },
  {
    title: "10-year frame warranty",
    body: "Solid joinery, covered for a decade against defects in frame and finish.",
  },
];

export function Promises() {
  return (
    <section className="shell mt-24 md:mt-32" aria-label="Delivery, trial and warranty">
      <ul className="grid divide-y divide-stone border-y border-stone md:grid-cols-3 md:divide-x md:divide-y-0">
        {PROMISES.map((p) => (
          <li key={p.title} className="py-8 md:px-8 md:py-10 md:first:pl-0 md:last:pr-0">
            <p className="font-display text-2xl leading-tight">{p.title}</p>
            <p className="mt-2 max-w-[34ch] text-ink-soft">{p.body}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
