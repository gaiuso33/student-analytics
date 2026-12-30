import { ResponsiveContainer } from "recharts";

function ChartCard({ title, note, empty, wide = false, height, children }) {
  return (
    <section className={`chart-card${wide ? " chart-card--wide" : ""}`}>
      <h2>{title}</h2>
      {note && !empty && <p className="chart-card__note">{note}</p>}
      {empty ? (
        <p className="state">Not enough data to draw this chart.</p>
      ) : (
        <div className="chart-card__plot" style={height ? { height } : undefined}>
          <ResponsiveContainer width="100%" height="100%">
            {children}
          </ResponsiveContainer>
        </div>
      )}
    </section>
  );
}

export default ChartCard;
