"""Host-only operator tool. No network routes or user impersonation."""

import argparse
import json

import market as m


def resolve(oid, result, reason, price):
    with m.tx(True) as c:
        o = m.find_order(c, oid)
        m.require(
            o and o["status"] == "dispute" and o["price"] == price,
            "订单状态或金额不符",
            409,
        )
        m.require(
            result in ("done", "refund") and 4 <= len(reason.strip()) <= 240,
            "需要填写 4 至 240 字的核实依据",
        )
        m.settle(c, o, result)
        c.execute(
            "INSERT INTO market_reviews(order_id,result,reason,created) VALUES(?,?,?,?)",
            (oid, result, reason, m.now()),
        )


def approve(i, revision, reason):
    with m.tx(True) as c:
        row = m.item(c, i)
        t = m.digital.terms(c, row)
        m.require(
            t["pending"]
            and t["revision"] == revision
            and t["kind"] == "数字服务"
            and row["state"] in ("live", "hidden"),
            "仅可批准已核实且版本一致的数字服务",
            409,
        )
        m.require(4 <= len(reason.strip()) <= 240, "请记录核实依据")
        c.execute(
            "INSERT INTO market_approvals VALUES(?,?,?,?)",
            (i, revision, reason, m.now()),
        )
        c.execute(
            "UPDATE market_terms SET approved=1 WHERE item=? AND revision=?",
            (i, revision),
        )


def show():
    with m.tx() as c:
        waiting = []
        for r in c.execute("SELECT * FROM market_items WHERE state='live'"):
            info = m.digital.terms(c, r)
            if info["pending"]:
                waiting.append([r["id"], info["revision"], info["kind"]])
        print(
            "代充待审（商品编号、版本、类型）", json.dumps(waiting, ensure_ascii=False)
        )
        queries = {
            "对账结果": "SELECT checked,failed,details FROM market_checks",
            "平台累计手续费": "SELECT coalesce(sum(amount),0) points FROM market_fees",
            "待核查": "SELECT id,item,price,status,updated FROM market_orders WHERE status='dispute' OR (status='sent' AND updated<unixepoch()-604800)",
            "最近举报": "SELECT item,uid,reason,created FROM market_reports ORDER BY created DESC LIMIT 50",
        }
        for name, sql in queries.items():
            print(
                name, json.dumps([dict(r) for r in c.execute(sql)], ensure_ascii=False)
            )


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--approve-item", type=int)
    parser.add_argument("--revision", type=int)
    parser.add_argument("--order", type=int)
    parser.add_argument("--price", type=int)
    parser.add_argument("--reason")
    parser.add_argument("--result", choices=["done", "refund"])
    parser.add_argument("--apply", action="store_true")
    a = parser.parse_args()
    if a.apply and a.approve_item:
        if not a.reason or not a.revision or a.order:
            parser.error("请指定商品、版本和授权核实依据")
        approve(a.approve_item, a.revision, a.reason)
    elif a.apply:
        if not all([a.order, a.price, a.reason, a.result]):
            parser.error("请指定订单号、积分金额、核实依据和裁定结果")
        resolve(a.order, a.result, a.reason, a.price)
    show()
