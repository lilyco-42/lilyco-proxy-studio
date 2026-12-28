import React, { useState as S, useEffect as E, useRef } from "react";
import { createRoot } from "react-dom/client";
import {
  Store,
  KeyRound,
  Wrench,
  Search,
  Plus,
  Heart,
  MessageCircle,
  UserRound,
  MapPin,
  Camera,
  Armchair,
  Shirt,
  BookOpen,
  Dumbbell,
  Gamepad2,
  Boxes,
  Monitor,
  House,
  PackageOpen,
  X,
  ChevronRight,
  ArrowUpRight,
  ShoppingBag,
  ImagePlus,
  Wallet,
  Send,
  Info,
} from "lucide-react";
import hero from "./hero.png";
import "@lyco-team/lilyco-ui/styles.css";
import { DigitalFields, WalletSummary, Verify, kinds } from "./Digital";
import { DirectTopupBuy } from "./DirectTopupBuy";
import "./style.css";

function syncMarketTheme() {
  try {
    const saved = localStorage.getItem("lyco.mode");
    if (saved === "light" || saved === "dark") {
      document.documentElement.dataset.mode = saved;
    } else {
      delete document.documentElement.dataset.mode;
    }
  } catch {
    /* private browser */
  }
}
syncMarketTheme();
window.addEventListener("storage", (e) => {
  if (e.key === "lyco.mode") syncMarketTheme();
});
const cats = [
  "全部",
  "虚拟商品",
  "数字服务",
  "数码",
  "家电",
  "家居",
  "服饰",
  "书籍",
  "运动",
  "潮玩",
  "其他",
];
const symbols = [
  Store,
  KeyRound,
  Wrench,
  Camera,
  Monitor,
  Armchair,
  Shirt,
  BookOpen,
  Dumbbell,
  Gamepad2,
  Boxes,
];
const names = {
  live: "在售",
  held: "交易中",
  sold: "已售",
  hidden: "已下架",
  paid: "待交付",
  sent: "待确认收货",
  dispute: "争议中",
  done: "已完成",
  refund: "已退款",
};
const photo = (name) => "/market/api/photo/" + name;
const date = (t) =>
  new Date(t * 1000).toLocaleString("zh-CN", {
    month: "numeric",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
const label = (u) => "集友 " + String(u).padStart(4, "0");
async function api(path, data, actor) {
  const res = await fetch("/market/api/" + path, {
    method: data ? "POST" : "GET",
    cache: "no-store",
    headers: {
      "X-Lilyco-Market": "1",
      "X-Market-User": String(actor || ""),
      "Content-Type": "application/json",
    },
    body: data ? JSON.stringify(data) : undefined,
  });
  const result = await res.json().catch(() => null);
  if (!res.ok || !result)
    throw Error(
      typeof result?.detail === "string"
        ? result.detail
        : "加载失败，请稍后重试",
    );
  return result;
}
async function compress(file) {
  if (!file.type.startsWith("image/") || file.size > 12000000)
    throw Error("请选择 12 MB 以内的照片");
  const img = await createImageBitmap(file);
  const scale = Math.min(1, 1250 / Math.max(img.width, img.height));
  const canvas = document.createElement("canvas");
  canvas.width = img.width * scale;
  canvas.height = img.height * scale;
  canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
  img.close();
  return canvas.toDataURL("image/jpeg", 0.8).split(",")[1];
}
function Modal({ title, close, children }) {
  const ref = useRef(null);
  E(() => {
    const node = ref.current;
    node.showModal();
    document.body.style.overflow = "hidden";
    return () => {
      node.close();
      document.body.style.overflow = "";
    };
  }, []);
  return (
    <dialog
      ref={ref}
      onCancel={close}
      aria-label={title}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <section>
        <header>
          <h2>{title}</h2>
          <button aria-label="关闭" onClick={close}>
            <X />
          </button>
        </header>
        {children}
      </section>
    </dialog>
  );
}
function Publish({ submit, busy, notify, edit }) {
  const [kind, setKind] = S(edit?.kind || "实物");
  const [photos, set] = S([]),
    [price, P] = S(edit?.price || ""),
    [loading, L] = S(false);
  async function images(e) {
    const files = Array.from(e.target.files);
    e.target.value = "";
    if (files.length + photos.length > 5) return notify("最多添加 5 张照片");
    L(true);
    try {
      const batch = [];
      for (const file of files) batch.push(await compress(file));
      set([...photos, ...batch]);
    } catch (err) {
      notify(err.message);
    } finally {
      L(false);
    }
  }
  const valid =
    Number(price) >= 5 && Number(price) <= 100000 && Number(price) % 5 === 0;
  return (
    <form
      className="stack"
      onSubmit={(e) => {
        e.preventDefault();
        submit({
          ...Object.fromEntries(new FormData(e.currentTarget)),
          photos,
          kind,
          revision: edit?.revision,
          price: Number(price),
        });
      }}
    >
      <label>
        商品类型
        <select
          name="kind"
          value={kind}
          onChange={(e) => setKind(e.target.value)}
        >
          {kinds.map((v) => (
            <option key={v}>{v}</option>
          ))}
        </select>
      </label>
      {edit ? (
        <div className="line">
          <img width="58" height="58" alt="" src={photo(edit.photos[0])} />
          <small>编辑保留原图。请勿在公开图片及描述中展示卡密。</small>
        </div>
      ) : (
        <div className="photos">
          {photos.map((p, i) => (
            <button
              key={i}
              type="button"
              aria-label="移除照片"
              onClick={() => set(photos.filter((_, j) => i !== j))}
            >
              <img src={"data:image/jpeg;base64," + p} />
              <X size={16} />
            </button>
          ))}
          {photos.length < 5 && (
            <label>
              <ImagePlus />
              {loading ? "处理中" : "加照片 " + photos.length + "/5"}
              <input
                hidden
                disabled={loading}
                type="file"
                multiple
                accept="image/*"
                onChange={images}
              />
            </label>
          )}
        </div>
      )}
      <input
        defaultValue={edit?.title}
        name="title"
        maxLength="52"
        required
        placeholder={
          kind === "实物" ? "物品名称、品牌和型号" : "名称与规格，请勿填入卡密"
        }
      />
      <textarea
        defaultValue={edit?.description}
        name="description"
        rows="4"
        required
        maxLength="1200"
        placeholder={
          kind === "实物"
            ? "描述使用情况、瑕疵、配件等。请勿公开联系方式。"
            : "说明商品用途、授权来源和使用条件，不要写入交付内容。"
        }
      />
      {kind === "实物" ? (
        <div className="two">
          <label>
            分类
            <select name="category" defaultValue={edit?.category}>
              {cats.slice(3).map((v) => (
                <option key={v}>{v}</option>
              ))}
            </select>
          </label>
          <label>
            成色
            <select name="quality" defaultValue={edit?.quality}>
              {["几乎全新", "全新", "轻微使用", "明显使用"].map((v) => (
                <option key={v}>{v}</option>
              ))}
            </select>
          </label>
          <label>
            所在城市
            <input
              defaultValue={edit?.city}
              name="city"
              required
              placeholder="如 杭州"
              maxLength="24"
            />
          </label>
          <label>
            交付方式
            <select defaultValue={edit?.delivery} name="delivery">
              <option>面交</option>
              <option>包邮</option>
              <option>面交或包邮</option>
            </select>
          </label>
        </div>
      ) : (
        <DigitalFields kind={kind} edit={edit} />
      )}
      <label>
        售价 · 积分
        <input
          type="number"
          name="price"
          min="5"
          max="100000"
          step="5"
          placeholder="5 的倍数"
          required
          value={price}
          onChange={(e) => P(e.target.value)}
        />
      </label>
      <div className="note">
        {valid && (
          <div>
            按充值比例约 ¥{(Number(price) / 10).toFixed(2)} · 1 元充值 10 积分
          </div>
        )}
        成交手续费 20%
        {valid
          ? "（" + price / 5 + " 积分），预计到手 " + (price / 5) * 4 + " 积分"
          : "，收货后结算 80% 给你"}
        。仅限站内消费，不提供提现。
      </div>
      <small>
        仅发布有权转让的商品或合法服务。禁止账号买卖、索取密码、验证码、Cookie
        及站外收款。
      </small>
      <button
        className="yellow"
        disabled={busy || loading || (!edit && !photos.length) || !valid}
      >
        {edit ? "保存修改" : "发布闲置"}
      </button>
    </form>
  );
}
function App() {
  const [home, H] = S({ items: [] }),
    [mine, M] = S({ items: [], orders: [], chats: [] }),
    [tab, T] = S("集市"),
    [panel, D] = S(null),
    [q, Q] = S(""),
    [city, C] = S(""),
    [cat, K] = S("全部"),
    [sort, O] = S(""),
    [ver, V] = S(0),
    [offset, F] = S(0),
    [busy, B] = S(false),
    [msg, N] = S(""),
    [loading, L] = S(true),
    [error, A] = S(""),
    [chats, G] = S([]),
    [pos, P] = S(0),
    [directPayItemId, setDirectPayItemId] = S(null);
  const timer = useRef(),
    lock = useRef(false),
    end = useRef(),
    search = useRef();
  const { uid, items, balance, more } = home;
  const login = () => D({ kind: "登录后继续" });
  const notify = (s) => {
    N(s);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => N(""), 3200);
  };
  const refresh = () => {
    F(0);
    V((n) => n + 1);
  };
  const nav = (name) => {
    if (name !== "集市" && !uid) return login();
    D(null);
    T(name);
    Q("");
    C("");
    K("全部");
    O("");
    if (search.current) search.current.value = "";
    refresh();
    window.scrollTo(0, 0);
  };
  const publish = () => (uid ? D({ kind: "发布闲置" }) : login());
  const thread = (i, buyer, title) => {
    if (!uid) return login();
    G([]);
    D({ kind: "私聊", i, buyer, title });
  };
  const r = panel?.row;
  E(() => {
    let dead = false;
    L(true);
    A("");
    const params = new URLSearchParams({
      q,
      city,
      category: cat === "全部" ? "" : cat,
      sort,
      offset,
      fav: tab === "收藏",
    });
    Promise.all([
      api("home?" + params),
      ["我的", "订单", "消息"].includes(tab) ? api("mine") : null,
    ])
      .then(([h, m]) => {
        if (dead) return;
        H((old) => ({
          ...h,
          items: offset ? [...old.items, ...h.items] : h.items,
        }));
        if (m) M(m);
      })
      .catch((e) => {
        if (!dead) {
          H({ items: [] });
          A(e.message);
          M({ items: [], orders: [], chats: [] });
        }
      })
      .finally(() => {
        if (!dead) L(false);
      });
    return () => {
      dead = true;
    };
  }, [q, city, cat, sort, offset, ver, tab]);
  E(() => {
    const focus = () => {
      if (!panel || panel.kind === "登录后继续") {
        D(null);
        refresh();
      }
    };
    window.addEventListener("focus", focus);
    return () => window.removeEventListener("focus", focus);
  }, [panel]);
  E(() => {
    if (panel?.kind !== "私聊") return;
    let dead = false;
    const poll = () =>
      api("chat/" + panel.i + "/" + panel.buyer)
        .then((v) => {
          if (!dead) G(v);
        })
        .catch((e) => {
          if (!dead) notify(e.message);
        });
    poll();
    const interval = setInterval(poll, 5000);
    return () => {
      dead = true;
      clearInterval(interval);
    };
  }, [panel]);
  E(() => {
    end.current?.scrollIntoView({ block: "nearest" });
  }, [chats.length]);
  async function act(path, data, text, after) {
    if (!uid) return login();
    if (lock.current) return;
    lock.current = true;
    B(true);
    try {
      const result = await api(path, data, uid);
      if (result.reauth) {
        D({
          kind: "安全验证",
          path,
          data,
          text,
          after,
          title: r?.title || panel?.title,
          price: result.price,
          proof: result.reauth,
        });
        return;
      }
      if (result.content) {
        D({ kind: "查看交付", content: result.content });
        return;
      }
      if (text) notify(text);
      if (after) await after();
      else {
        D(null);
        refresh();
      }
    } catch (e) {
      notify(e.message);
    } finally {
      lock.current = false;
      B(false);
    }
  }
  const fav = (row) =>
    act(
      "item/" + row.id + "/fav",
      { liked: !row.liked },
      row.liked ? "已取消收藏" : "已收藏",
      () => {
        if (r) D({ ...panel, row: { ...r, liked: !r.liked } });
        refresh();
      },
    );
  function order(o, a) {
    const d = {};
    if (a === "send") {
      d.note = prompt(
        o.delivery === "人工交付"
          ? "请填写交付凭据或完成说明，禁止索取买家密码和验证码。"
          : "请填写快递公司和单号，或面交情况。请在实际交付后提交。",
      );
      if (!d.note) return;
    }
    if (a === "dispute") {
      d.reason = prompt("请描述争议情况。结算将暂停，双方可在私聊中协商。");
      if (!d.reason) return;
    }
    if (
      a === "confirm" &&
      !confirm(
        "确认已经验收物品？将结算 " +
          (o.price - o.fee) +
          " 积分给卖家，平台收取 " +
          o.fee +
          " 积分。确认后不可撤销。",
      )
    )
      return;
    if (
      a === "refund" &&
      !confirm("确认取消交易并将 " + o.price + " 积分全额退给买家？")
    )
      return;
    act("order/" + o.id + "/" + a, d, "订单已更新");
  }
  function cards(list) {
    return (
      <div className="cards">
        {list.map((v) => (
          <article key={v.id}>
            <button
              className="card"
              onClick={() => {
                P(0);
                D({ kind: "闲置详情", row: v });
              }}
            >
              <img src={photo(v.photos[0])} loading="lazy" alt={v.title} />
              <div className="copy">
                <b>{v.title}</b>
                <p className="meta">
                  {v.pending ? "待平台审核" : v.quality} · {v.delivery}
                </p>
                <span className="price">
                  {v.price} <small>积分</small>
                </span>
                <div className="meta line">
                  <MapPin size={14} />
                  {v.city}
                  <span>
                    {v.seller === uid ? names[v.state] : label(v.seller)}
                  </span>
                </div>
              </div>
            </button>
            {v.state === "live" && (
              <button
                aria-label="收藏物品"
                className={"heart " + (v.liked ? "red" : "")}
                onClick={() => fav(v)}
              >
                <Heart size={18} fill={v.liked ? "currentColor" : "none"} />
              </button>
            )}
          </article>
        ))}
      </div>
    );
  }
  const tabs = [
    ["集市", House],
    ["收藏", Heart],
    ["消息", MessageCircle],
    ["订单", ShoppingBag],
    ["我的", UserRound],
  ];
  const browse = tab === "集市" || tab === "收藏";
  const filtered = q || city || cat !== "全部";
  const empty =
    tab === "我的"
      ? mine.items.length === 0
      : tab === "订单"
        ? mine.orders.length === 0
        : tab === "消息"
          ? mine.chats.length === 0
          : items.length === 0;
  const close = () => D(null);
  return (
    <>
      <nav>
        <div className="wrap bar">
          <a href="/" className="brand">
            <span>
              <Store size={23} />
            </span>
            Lilyco
          </a>
          <button className="marketTitle" onClick={() => nav("集市")}>
            闲置集市
          </button>
          <form
            className="search"
            onSubmit={(e) => {
              e.preventDefault();
              T("集市");
              Q(search.current.value.trim());
              refresh();
            }}
          >
            <Search size={19} />
            <input
              ref={search}
              type="search"
              maxLength="80"
              placeholder="搜一搜你想要的闲置"
              aria-label="搜索闲置"
              onChange={(e) => {
                if (!e.target.value) {
                  Q("");
                  F(0);
                }
              }}
            />
            <button>搜索</button>
          </form>
          <div className="tabs">
            {tabs.map(([n, Icon]) => (
              <button
                className={tab === n ? "on" : ""}
                key={n}
                onClick={() => nav(n)}
              >
                <Icon size={19} />
                {n === "我的" && !uid ? "登录" : n}
              </button>
            ))}
          </div>
          <button className="yellow post" onClick={publish}>
            <Plus size={19} />
            发闲置
          </button>
        </div>
      </nav>
      <main className="wrap">
        {browse && (
          <>
            {tab === "集市" && !filtered && (
              <div className="hero">
                <img src={hero} alt="相机、耳机与书籍" />
                <div className="intro">
                  <div className="eyebrow">
                    LILYCO &nbsp; / &nbsp; SECOND HAND
                  </div>
                  <h1>
                    让闲置，
                    <br />
                    遇见新主人。
                  </h1>
                  <button className="dark" onClick={publish}>
                    发布我的闲置 <ArrowUpRight size={18} />
                  </button>
                </div>
              </div>
            )}
            <div className="categories">
              {cats.map((n, i) => {
                const Icon = symbols[i];
                return (
                  <button
                    key={n}
                    className={cat === n ? "chosen" : ""}
                    onClick={() => {
                      if (["虚拟商品", "数字服务"].includes(n)) C("");
                      K(n);
                      F(0);
                    }}
                  >
                    <Icon size={23} strokeWidth={1.8} />
                    {n}
                  </button>
                );
              })}
            </div>
          </>
        )}
        <div className="toolbar">
          <h2>
            {tab === "集市"
              ? q
                ? "搜索结果"
                : cat === "全部"
                  ? "最新发布"
                  : cat
              : tab === "我的"
                ? "我发布的"
                : tab === "订单"
                  ? "买卖订单"
                  : tab === "消息"
                    ? "我的消息"
                    : "我的收藏"}
          </h2>
          {browse && (
            <>
              {!["虚拟商品", "数字服务"].includes(cat) && (
                <label className="city">
                  <MapPin size={16} />
                  <input
                    placeholder="全部城市"
                    value={city}
                    maxLength="24"
                    onChange={(e) => {
                      C(e.target.value);
                      F(0);
                    }}
                  />
                </label>
              )}
              <select
                aria-label="排序"
                value={sort}
                onChange={(e) => {
                  O(e.target.value);
                  F(0);
                }}
              >
                <option value="">最新上架</option>
                <option value="low">价格从低到高</option>
                <option value="high">价格从高到低</option>
              </select>
            </>
          )}
          {!browse && <button onClick={refresh}>刷新</button>}
          <button className="rules" onClick={() => D({ kind: "交易规则" })}>
            <Info size={16} />
            交易规则
          </button>
        </div>
        {tab === "我的" && <WalletSummary uid={uid} summary={mine.wallet} />}
        {error ? (
          <div className="empty">
            {error}
            <button onClick={refresh}>重试</button>
          </div>
        ) : loading && !offset ? (
          <div className="empty">加载中…</div>
        ) : empty ? (
          <div className="empty">
            <PackageOpen size={48} strokeWidth={1.5} />
            <h3>
              {filtered
                ? "暂时没有符合条件的物品"
                : tab === "集市"
                  ? "集市刚开张，等你来摆摊"
                  : "暂无" + (tab === "我的" ? "发布的闲置" : tab)}
            </h3>
            <button
              className="yellow"
              onClick={
                filtered || !["我的", "集市"].includes(tab)
                  ? () => nav("集市")
                  : publish
              }
            >
              {filtered
                ? "清除筛选"
                : !["我的", "集市"].includes(tab)
                  ? "去逛集市"
                  : "发布闲置"}
            </button>
          </div>
        ) : browse ? (
          <>
            {cards(items)}
            {more && (
              <button
                className="load"
                disabled={loading}
                onClick={() => F(offset + 24)}
              >
                加载更多
              </button>
            )}
          </>
        ) : tab === "我的" ? (
          cards(mine.items)
        ) : tab === "消息" ? (
          mine.chats.map((c) => (
            <button
              key={c.item + "-" + c.buyer}
              className="conversation"
              onClick={() => thread(c.item, c.buyer, c.title)}
            >
              <MessageCircle />
              <div>
                <b>
                  {c.title} · {label(c.buyer === uid ? c.seller : c.buyer)}
                </b>
                <p>{c.body}</p>
              </div>
              <ChevronRight />
            </button>
          ))
        ) : (
          mine.orders.map((o) => {
            const buyer = o.buyer === uid,
              paid = o.status === "paid",
              open = ["sent", "dispute"].includes(o.status);
            return (
              <section className="order" key={o.id}>
                <small>
                  #{o.id} · {buyer ? "我买到的" : "我卖出的"} ·{" "}
                  {date(o.created)}
                </small>
                <h3>
                  {o.title} <span>{names[o.status]}</span>
                </h3>
                <p>
                  {o.price} 积分 ·{" "}
                  {o.status === "refund"
                    ? "全额退回，免手续费"
                    : "手续费 " +
                      o.fee +
                      " · 卖家到手 " +
                      (o.price - o.fee)}{" "}
                  · {o.delivery}
                </p>
                <div className="actions">
                  <button onClick={() => thread(o.item, o.buyer, o.title)}>
                    联系{buyer ? "卖家" : "买家"}
                  </button>
                  {buyer && o.delivered === 1 && o.status !== "refund" && (
                    <button
                      onClick={() => act("order/" + o.id + "/reveal", {}, "")}
                    >
                      查看交付
                    </button>
                  )}
                  {(paid || (!buyer && open)) && (
                    <button onClick={() => order(o, "refund")}>
                      {paid ? "取消交易" : "退款给买家"}
                    </button>
                  )}
                  {buyer && o.status === "sent" && (
                    <button onClick={() => order(o, "dispute")}>
                      申请售后
                    </button>
                  )}
                  {!buyer && paid && (
                    <button className="yellow" onClick={() => order(o, "send")}>
                      登记交付
                    </button>
                  )}
                  {buyer && open && (
                    <button
                      className="yellow"
                      onClick={() => order(o, "confirm")}
                    >
                      确认收货
                    </button>
                  )}
                </div>
              </section>
            );
          })
        )}
        <footer>
          <a href="/">← Lilyco 首页</a>
          <button onClick={() => D({ kind: "交易规则" })}>
            成交收取 20% 手续费 · 查看规则
          </button>
        </footer>
      </main>
      {panel && (
        <Modal title={panel.kind} close={close}>
          {panel.kind === "安全验证" && (
            <Verify
              panel={panel}
              busy={busy}
              retry={() =>
                act(
                  panel.path,
                  { ...panel.data, proof: panel.proof },
                  panel.text,
                  panel.after,
                )
              }
            />
          )}
          {panel.kind === "查看交付" && (
            <div className="stack">
              <small>仅限你本人使用，请妥善保存。请先验收，再确认收货。</small>
              <pre className="protected">{panel.content}</pre>
              <button className="yellow" onClick={close}>
                关闭
              </button>
            </div>
          )}
          {panel.kind === "登录后继续" && (
            <div className="stack">
              <p>使用 Lilyco 账号发布、收藏或购买物品。登录完成后回到此页。</p>
              <a
                className="yellow"
                href="/account/?from=wallet"
                target="_blank"
                rel="noopener"
              >
                前往账号中心 ↗
              </a>
              <button
                onClick={() => {
                  close();
                  refresh();
                }}
              >
                我已登录，刷新集市
              </button>
            </div>
          )}
          {panel.kind === "交易规则" && (
            <div className="stack rulesText">
              <b>01 &nbsp; 私聊确认</b>
              可交易实物、授权卡密、数字资源与服务。请先核实授权、期限和售后条件。不要站外转账或提供密码、验证码、Cookie。
              <b>02 &nbsp; 拍下与交付</b>
              只扣实付积分，拍下后暂存。实物及人工服务交付前双方可取消。自动交付商品拍下即发货，请到订单查看内容。交付后若有问题可申请售后暂停结算，由卖家退款或买家确认。如协商失败，平台可人工核查争议订单。
              <b>03 &nbsp; 确认后结算</b>成交价的 20% 计作平台手续费，卖家得
              80%。例如 100 积分成交，平台收 20，卖家得
              80。积分仅供站内使用，不支持提现。请验货后再确认，系统不会自动确认收货。
            </div>
          )}
          {["发布闲置", "编辑商品"].includes(panel.kind) && (
            <Publish
              notify={notify}
              busy={busy}
              edit={panel.edit}
              submit={(d) =>
                act(
                  panel.edit ? "item/" + panel.edit.id + "/edit" : "publish",
                  d,
                  panel.edit ? "已保存" : "发布成功",
                  () => nav("我的"),
                )
              }
            />
          )}
          {panel.kind === "私聊" && (
            <>
              <b>{panel.title}</b>
              <p className="note">请在站内交易，避免泄露密码或验证码。</p>
              <div className="log">
                {chats.map((c, i) => (
                  <div key={i} className={c.sender === uid ? "self" : ""}>
                    <small>
                      {label(c.sender)} · {date(c.created)}
                    </small>
                    <p>{c.body}</p>
                  </div>
                ))}
                <div ref={end} />
              </div>
              <form
                className="compose"
                onSubmit={(e) => {
                  e.preventDefault();
                  const f = e.currentTarget;
                  act(
                    "item/" + panel.i + "/message",
                    { buyer: panel.buyer, body: f.elements.body.value },
                    "",
                    () => {
                      f.reset();
                      D({ ...panel });
                    },
                  );
                }}
              >
                <input
                  required
                  maxLength="600"
                  name="body"
                  placeholder="说点什么…"
                />
                <button className="yellow" disabled={busy}>
                  <Send size={18} />
                  发送
                </button>
              </form>
            </>
          )}
          {r && (
            <div className="stack">
              <img className="large" src={photo(r.photos[pos])} alt={r.title} />
              {r.photos.length > 1 && (
                <div className="thumbs">
                  {r.photos.map((s, j) => (
                    <button onClick={() => P(j)} key={s}>
                      <img src={photo(s)} />
                    </button>
                  ))}
                </div>
              )}
              <div className="line">
                <h2>{r.title}</h2>
                <span className="price">{r.price} 积分</span>
              </div>
              <small>
                {label(r.seller)} · {r.city} · {r.quality} · {r.delivery}
              </small>
              <div className="body">{r.description}</div>
              {r.validity && (
                <div className="stack digital">
                  <b>
                    {r.kind} · {r.delivery}
                  </b>
                  <div>期限说明　{r.validity}</div>
                  <div>售后约定　{r.support}</div>
                </div>
              )}
              {r.pending && (
                <div className="note">
                  代充类商品待审核，暂不可下单。请按数字服务填写授权来源与售后约定。严禁索取密码、验证码或
                  Cookie。
                </div>
              )}
              {r.seller === uid ? (
                <>
                  <p className="note">
                    {names[r.state]} · 成交后预计到手 {(r.price / 5) * 4} 积分
                  </p>
                  {["live", "hidden"].includes(r.state) && (
                    <button onClick={() => D({ kind: "编辑商品", edit: r })}>
                      编辑商品
                    </button>
                  )}
                  {["live", "hidden"].includes(r.state) && (
                    <button
                      className="yellow"
                      onClick={() =>
                        act(
                          "item/" +
                            r.id +
                            (r.state === "live" ? "/hide" : "/show"),
                          {},
                          "状态已更新",
                        )
                      }
                    >
                      {r.state === "live" ? "下架" : "重新上架"}
                    </button>
                  )}
                </>
              ) : (
                <>
                  <small>
                    买家支付 {r.price} 实付积分，确认收货后卖家得{" "}
                    {(r.price / 5) * 4}，平台收 {r.price / 5}。
                    {uid ? "你的可用积分 " + balance : ""}
                  </small>
                  <div className="actions">
                    <button
                      onClick={() => {
                        const reason = prompt("举报原因");
                        if (reason)
                          act(
                            "item/" + r.id + "/report",
                            { reason },
                            "举报已提交",
                          );
                      }}
                    >
                      举报
                    </button>
                    <button onClick={() => fav(r)}>
                      {r.liked ? "取消收藏" : "收藏"}
                    </button>
                    <button onClick={() => thread(r.id, uid, r.title)}>
                      聊一聊
                    </button>
                    {r.pending ? (
                      <button disabled>待审核</button>
                    ) : uid && balance < r.price ? (
                      <button
                        className="yellow"
                        disabled={busy}
                        onClick={() =>
                          setDirectPayItemId(
                            directPayItemId === r.id ? null : r.id,
                          )
                        }
                      >
                        {directPayItemId === r.id
                          ? "收起扫码支付"
                          : "扫码补差拍下"}
                      </button>
                    ) : (
                      <button
                        className="yellow"
                        disabled={busy}
                        onClick={() => {
                          if (!uid) return login();
                          if (
                            confirm(
                              "确认从钱包扣除 " +
                                r.price +
                                (r.delivery === "自动交付"
                                  ? " 实付积分？付款后立即交付，不能直接取消。"
                                  : " 实付积分拍下此物品？交付前可取消。"),
                            )
                          )
                            act(
                              "item/" + r.id + "/buy",
                              { price: r.price, revision: r.revision },
                              r.delivery === "自动交付"
                                ? "已自动发货，请查看交付"
                                : "拍下成功，请私聊卖家安排交付",
                              () => nav("订单"),
                            );
                        }}
                      >
                        立即拍下
                      </button>
                    )}
                  </div>
                  {uid && balance < r.price && directPayItemId === r.id && (
                    <DirectTopupBuy
                      item={r}
                      balance={balance}
                      onCancel={() => setDirectPayItemId(null)}
                      onPaid={async () => {
                        await act(
                          "item/" + r.id + "/buy",
                          { price: r.price, revision: r.revision },
                          r.delivery === "自动交付"
                            ? "已自动发货，请查看交付"
                            : "拍下成功，请私聊卖家安排交付",
                          () => {
                            setDirectPayItemId(null);
                            nav("订单");
                          },
                        );
                      }}
                    />
                  )}
                </>
              )}
            </div>
          )}
          {msg && (
            <div role="status" className="notice">
              {msg}
            </div>
          )}
        </Modal>
      )}
      {!panel && msg && (
        <div role="status" className="notice">
          {msg}
        </div>
      )}
    </>
  );
}
createRoot(document.getElementById("root")).render(<App />);
