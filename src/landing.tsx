import { useState } from "react";
import { createRoot } from "react-dom/client";
import {
  ArrowUpRight,
  ArrowRight,
  Wheat as Brand,
  PackageCheck,
  ScanBarcode,
  ListFilter,
  ClipboardList,
} from "lucide-react";
import "@fontsource-variable/dm-sans";
import "./landing.css";
import { initial, allocate, apply } from "./domain";

const params = new URLSearchParams(location.search);
const vi = params.has("lang")
  ? params.get("lang") === "vi"
  : document.referrer.split("?")[0].endsWith("/vi.html") ||
    navigator.language.startsWith("vi");
const t = (en: string, vn: string) => (vi ? vn : en);
document.documentElement.lang = t("en", "vi");
const source = "https://github.com/Anhvu1107/lotwise-inventory";
const guide = source + "#run-locally";
const publicPage = import.meta.env.MODE === "overview";
const enter = publicPage ? guide : "./app.html";
const flip = () => {
  const url = new URL(location.href);
  url.searchParams.set("lang", vi ? "en" : "vi");
  location.assign(url);
};
const product = "Lotwise";
const openText = t("Open inventory", "Mở kho hàng");
function Action() {
  return (
    <a className="action" data-open href={enter}>
      {publicPage ? t("Run locally", "Hướng dẫn chạy") : openText}
      <ArrowRight size={19} />
    </a>
  );
}
const mark = (
  <a href="#start" className="wordmark">
    <Brand size={28} strokeWidth={2.25} />
    {product}
  </a>
);
function Header() {
  return (
    <header id="start">
      <nav className="wrap" aria-label={t("Main", "Điều hướng")}>
        {mark}
        <div className="links">
          <a href="#features">{t("Stock control", "Quản lý kho")}</a>
          <button
            className="lang"
            onClick={flip}
            aria-label={t("Tiếng Việt", "English")}
          >
            {t("VI", "EN")}
          </button>
          <a className="sign" href={publicPage ? source : enter}>
            {publicPage ? t("Source", "Mã nguồn") : t("Sign in", "Đăng nhập")}
            <ArrowUpRight size={16} />
          </a>
        </div>
      </nav>
    </header>
  );
}
function Foot() {
  return (
    <footer className="wrap">
      {mark}
      <span>
        {t("Interactive preview · Sample data", "Xem thử · Dữ liệu mẫu")}
      </span>
      <a href={source}>
        GitHub <ArrowUpRight size={15} />
      </a>
    </footer>
  );
}
function Bag({ code, back = false }: { code: string; back?: boolean }) {
  return (
    <div className={"bag " + (back ? "back" : "")} aria-hidden="true">
      <div className="label">
        <span>LOTWISE</span>
        <svg
          viewBox="0 0 120 65"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
        >
          <circle cx="73" cy="20" r="13" fill="currentColor" />
          {Array.from({ length: 7 }, (_, i) => (
            <path
              key={i}
              d={
                "M3 " +
                (30 + 5 * i) +
                " Q31 " +
                (2 + i * 5) +
                " 70 " +
                (61 + i * 3) +
                " M53 " +
                (39 + i * 5) +
                " Q87 " +
                (8 + i * 6) +
                " 119 " +
                (22 + 5 * i)
              }
            />
          ))}
        </svg>
        <b>Espresso</b>
        <small>BLEND</small>
      </div>
      <code>{code}</code>
    </div>
  );
}
function Landing() {
  const [held, set] = useState(false);
  const stock = held
    ? apply(initial, { type: "quality", code: "ES-18", held: true }, 1)
    : initial;
  const { picks } = allocate(stock, 0, 25);
  return (
    <>
      <Header />
      <main>
        <div className="wrap display">
          <div className="intro">
            <div className="kicker">
              <ScanBarcode />
              {t("Perishable inventory", "Kho hàng có hạn sử dụng")}
            </div>
            <h1>
              {t("First to expire,", "Hết hạn trước,")}{" "}
              <em>{t("first to ship.", "xuất trước.")}</em>
            </h1>
            <p>
              {t(
                "Track fresh stock by lot. When an order comes in, pick the earliest expiry and skip batches on hold.",
                "Quản lý hàng theo lô. Khi có đơn mới, ưu tiên lô sắp hết hạn và bỏ qua hàng đang chờ kiểm tra.",
              )}
            </p>
            <Action />
          </div>
          <figure>
            <div className="shelf">
              <Bag code="ES-21" back />
              <Bag code="ES-18" />
              <div className="seal">
                25<small>{t("BAGS", "GÓI")}</small>
              </div>
            </div>
            <figcaption>
              <div>
                <span>{t("Pick list", "Phiếu xuất")}</span>
                <strong aria-live="polite" data-result>
                  {picks.map((p) => p.units + " × " + p.code).join(" + ")}
                </strong>
              </div>
              <button data-try onClick={() => set(!held)} aria-pressed={held}>
                {held
                  ? t("Release ES-18", "Mở lô ES-18")
                  : t("Hold ES-18", "Giữ lô ES-18")}
              </button>
            </figcaption>
          </figure>
        </div>
        <section id="features">
          <div className="wrap">
            <article>
              <PackageCheck />
              <h2>{t("Receive", "Nhập hàng")}</h2>
              <p>
                {t(
                  "Record quantity, expiry and a unique lot code at the door.",
                  "Ghi số lượng, hạn sử dụng và mã lô riêng khi nhận hàng.",
                )}
              </p>
            </article>
            <article>
              <ListFilter />
              <h2>{t("Allocate", "Soạn hàng")}</h2>
              <p>
                {t(
                  "Split orders across eligible lots. If stock runs short, the whole order waits.",
                  "Lấy hàng từ nhiều lô hợp lệ. Nếu hàng thiếu, cả đơn sẽ chờ xuất.",
                )}
              </p>
            </article>
            <article>
              <ClipboardList />
              <h2>{t("Trace", "Truy xuất")}</h2>
              <p>
                {t(
                  "Follow receipts, quality holds and shipments in the stock ledger.",
                  "Xem lịch sử nhập, tạm giữ và xuất hàng trong sổ kho.",
                )}
              </p>
            </article>
          </div>
        </section>
      </main>
      <Foot />
    </>
  );
}

createRoot(document.getElementById("root")!).render(<Landing />);
