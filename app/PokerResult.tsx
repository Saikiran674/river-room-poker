import { Award } from "./Award";
import "./poker-result.css";
export default function PokerResult({ g, Card }) {
  const rows =
    g.award.revealed ||
    g.ps
      .filter((p) => p.cards.length)
      .map((p) => ({
        name: p.name,
        cards: p.cards,
        folded: p.fold,
        amount: g.award.winners.find((w) => w.name === p.name)?.amount || 0,
      }));
  return (
    <div className="pokerResult">
      <section className="pokerWinners" aria-label="Winners and payouts">
        <Award data={g.award} showComments={false} />
        {g.award.pots?.map((pot, i) => (
          <div className="pokerPot" key={i}>
            <b>
              {i ? "Side pot " + i : "Main pot"} · {pot.amount.toLocaleString()}{" "}
              chips
            </b>
            <span>
              {pot.winners.join(" & ")}
              {pot.winners.length > 1 ? " · Split pot" : ""}
            </span>
          </div>
        ))}
      </section>
      <section className="pokerShowdown" aria-label="All players’ cards">
        <h3>Cards on the table</h3>
        <p>
          Best five cards decide the winner. Matching hands compare kickers from
          highest to lowest. Identical best-five hands split the pot; suits
          never break a tie.
        </p>
        {g.board.length > 0 && (
          <div className="pokerBoard">
            <small>Shared cards</small>
            <div>
              {g.board.map((c) => (
                <Card key={c} c={c} />
              ))}
            </div>
          </div>
        )}
        <div className="pokerRevealed">
          {rows.map((p) => (
            <article key={p.name} className={p.amount ? "paid" : ""}>
              <div className="pokerPlayer">
                <b>{p.name}</b>
                <span>
                  {p.amount
                    ? `+${p.amount.toLocaleString()} chips`
                    : p.folded
                      ? "Folded"
                      : "No payout"}
                </span>
              </div>
              <div className="pokerHole">
                {p.cards.map((c, i) => (
                  <Card key={i} c={c} />
                ))}
                <span>
                  {p.folded
                    ? "Folded · not eligible"
                    : p.hand || "Won by folds"}
                </span>
              </div>
              {!!p.five?.length && !p.folded && (
                <div className="pokerBest">
                  <small>Best five · {p.hand}</small>
                  <div>
                    {p.five.map((c) => (
                      <Card key={c} c={c} />
                    ))}
                  </div>
                </div>
              )}
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
