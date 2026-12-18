import { useCanEdit } from "../../shared/AccountPanel";
import type { Props } from "./main";

import { useState } from "react";
import { Boxes, PackageOpen, Archive, ArrowRight } from "lucide-react";
import { asOf, allocate, report, products } from "./domain";
export default function App({ state, send }: Props) {
  const readOnly = !useCanEdit();
  const [sku, select] = useState(0),
    [qty, edit] = useState("25"),
    [receive, mode] = useState(false),
    [code, name] = useState(""),
    [expiry, date] = useState("2027-01-22");
  const [lotFilter, showLot] = useState("");
  const history = state.log.filter(
    (e) => !lotFilter || e.codes?.includes(lotFilter),
  );
  const plan = allocate(
    state,
    sku,
    Number.isInteger(+qty) && +qty > 0 ? +qty : 0,
  );
  const inv = report(state);
  return (
    <main className="stack">
      <header className="spread">
        <div className="brand">
          <Boxes />
          Lotwise
        </div>
        <small>Stockroom 01 &nbsp; / &nbsp; Business date &nbsp; {asOf}</small>
      </header>
      <div className="spread">
        <h1>Inventory</h1>
        <span className="pill">
          <Archive size={16} />
          {inv.reduce((n, p) => n + p.usable, 0)} available units
        </span>
      </div>
      <div className="products">
        {inv.map((p, i) => (
          <button key={i} aria-pressed={i === sku} onClick={() => select(i)}>
            <span>{p.name}</span>
            <b>{p.usable}</b>
            <div>
              <i style={{ width: Math.min(p.usable, 100) + "%" }} />
            </div>
          </button>
        ))}
      </div>
      <div className="layout">
        <section className="panel">
          <h2>Batch register</h2>
          <div className="scroll">
            <table>
              <thead>
                <tr>
                  <th>Lot</th>
                  <th>Product</th>
                  <th>Expiry</th>
                  <th>Units</th>
                  <th>Status</th>
                  <th>Quality</th>
                </tr>
              </thead>
              <tbody>
                {state.lots
                  .toSorted((a, b) => a.expiry.localeCompare(b.expiry))
                  .map((l) => (
                    <tr key={l.code} className={l.sku === sku ? "focus" : ""}>
                      <td>
                        <b>{l.code}</b>
                      </td>
                      <td>{products[l.sku]}</td>
                      <td>{l.expiry}</td>
                      <td>{l.units}</td>
                      <td>
                        <span
                          className={
                            "pill " + (l.expiry < asOf ? "expired" : "")
                          }
                        >
                          {l.expiry < asOf
                            ? "Expired"
                            : l.held
                              ? "Held"
                              : l.units
                                ? "Ready"
                                : "Empty"}
                        </span>
                      </td>
                      <td>
                        {l.units > 0 && l.expiry >= asOf ? (
                          <button
                            disabled={readOnly}
                            aria-label={
                              (l.held ? "Release " : "Hold ") + l.code
                            }
                            onClick={() =>
                              send({
                                type: "quality",
                                code: l.code,
                                held: !l.held,
                              })
                            }
                          >
                            {l.held ? "Release" : "Hold"}
                          </button>
                        ) : (
                          "—"
                        )}
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </section>
        <form
          className="panel stack"
          onSubmit={async (e) => {
            e.preventDefault();
            if (
              await send(
                receive
                  ? { type: "receive", lot: { code, expiry, sku, units: +qty } }
                  : { type: "issue", sku, units: +qty },
              )
            ) {
              name("");
              edit("1");
            }
          }}
        >
          <div className="modes">
            <button
              type="button"
              aria-pressed={!receive}
              onClick={() => mode(false)}
            >
              Issue
            </button>
            <button
              type="button"
              aria-pressed={receive}
              onClick={() => mode(true)}
            >
              Receive
            </button>
          </div>
          <label>
            Product
            <select
              className="full"
              value={sku}
              onChange={(e) => select(+e.target.value)}
            >
              {products.map((p, i) => (
                <option key={i} value={i}>
                  {p}
                </option>
              ))}
            </select>
          </label>
          <label>
            Units
            <input
              className="full"
              type="number"
              min="1"
              max="9999"
              required
              value={qty}
              onChange={(e) => edit(e.target.value)}
            />
          </label>
          {receive ? (
            <>
              <label>
                Lot code
                <input
                  placeholder="ES-25"
                  className="full"
                  required
                  pattern="[A-Z0-9\-]{2,14}"
                  value={code}
                  onChange={(e) => name(e.target.value.toUpperCase())}
                />
              </label>
              <label>
                Expiry
                <input
                  className="full"
                  type="date"
                  required
                  min={asOf}
                  value={expiry}
                  onChange={(e) => date(e.target.value)}
                />
              </label>
            </>
          ) : (
            <div className="picks">
              <b className="row">
                <PackageOpen size={18} />
                Earliest expiry first
              </b>
              {plan.picks.map((p) => (
                <p className="spread" key={p.code}>
                  {p.code}
                  <b>{p.units} units</b>
                </p>
              ))}
              {plan.short > 0 && <span>Short by {plan.short} units</span>}
            </div>
          )}
          <button
            className="primary"
            disabled={readOnly || (!receive && !!plan.short)}
          >
            {receive ? "Receive stock" : "Issue stock"}
            <ArrowRight />
          </button>
        </form>
      </div>
      <section className="panel stack">
        <div className="spread">
          <h3>Movement log</h3>
          <select
            aria-label="Filter by lot"
            value={lotFilter}
            onChange={(e) => showLot(e.target.value)}
          >
            <option value="">All lots</option>
            {state.lots.map((l) => (
              <option key={l.code}>{l.code}</option>
            ))}
          </select>
        </div>
        {history.length ? (
          history.map((e) => (
            <p key={e.id}>
              #{e.id} · {e.detail}
            </p>
          ))
        ) : (
          <small>
            No matching movements. Held and expired stock stays out of the pick
            list.
          </small>
        )}
      </section>
    </main>
  );
}
