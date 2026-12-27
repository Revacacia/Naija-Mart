# Naija Mart economy: starting capital + break-even scenarios

Date: 24 Dec 2026. Prices/costs from `src/main.js` at this commit.

## Verdict

**Starting capital raised ₦60,000 → ₦70,000. Not higher — the game
must stay a challenge.**

Why ₦60,000 was too tight:

| Opening choice | Cost |
|---|---|
| Checkout terminal + shelf + fridge + produce crate | ₦26,000 |
| One box of every product (8 products) | ₦38,100 |
| Full opening total | **₦64,100** |
| Generator ₦9,000 + 5L fuel ₦2,750 | ₦11,750 |
| First rent (Day 5) | ₦9,000 |

At ₦60,000 a full opening was impossible on Day 1 and the player was
pushed toward the loan shark before learning the game. At ₦70,000:

- Full opening (₦64,100) leaves **₦5,900** — no generator yet, rent
  due Day 5 must be earned. Choices still bite.
- Lean opening (terminal + shelf + 4 cheap boxes = ₦26,700) leaves
  ₦43,300 for generator, radio, second shelf, or saving toward the
  ₦45,000 expansion.
- ₦75,000+ was rejected: full opening + generator + fuel would fit
  on Day 1 and remove the early-game tension.

## Assumptions

- Basket: average **2.25 items/customer** (1–3 wants + occasional extra).
- Margin/item: cheap mix (noodles/sausage/garri/plantain) **₦283**;
  full 8-product mix **₦529** (rice margin ₦2,000 pulls the average up).
- Rent ₦9,000 / 4 days = **₦2,250/day**. Fuel ≈ ₦693/day when the
  generator runs through a typical NEPA outage (1.26L × ₦550).
- Gross/day = served × 2.25 × margin. Net/day = gross − rent − fuel.
  Restock cost is already inside margin (price − cost).
- Break-even time = setup spend ÷ net/day: days until cumulative net
  cash returns the opening spend (inventory still on shelves ignored,
  so real break-even is a little sooner).

## Break-even scenarios

| Scenario | Setup | Served/day | Gross/day | Net/day | Break-even |
|---|---|---|---|---|---|
| Lean, slow, no generator | ₦26,700 | 10 | ₦6,356 | ₦4,106 | **6.5 days** |
| Lean, slow, with fuel | ₦26,700 | 10 | ₦6,356 | ₦3,413 | **7.8 days** |
| Lean, base | ₦26,700 | 14 | ₦8,899 | ₦5,956 | **4.5 days** |
| Full shop, slow | ₦64,100 | 10 | ₦11,897 | ₦8,954 | **7.2 days** |
| Full shop, base | ₦64,100 | 14 | ₦16,656 | ₦13,713 | **4.7 days** |
| Full shop, strong | ₦64,100 | 20 | ₦23,794 | ₦20,851 | **3.1 days** |
| Full shop + generator + fuel | ₦75,850 | 14 | ₦16,656 | ₦13,713 | **5.5 days** |

Operating break-even (cover rent + fuel only): **~5 customers/day**
lean mix, **~3 customers/day** full mix. Daily running costs are not
the challenge; capital timing is — rent on Day 5, restock boxes
(72 items ≈ 2–3 days of base sales), generator before evening trade,
and loan installments if the player borrows.

## Loan installments (new)

- ₦20,000 → repay ₦23,000 in **4 daily installments of ₦5,750**.
- ₦50,000 → repay ₦57,500 in **5 daily installments of ₦11,500**.
- ₦100,000 → repay ₦115,000 in **7 daily installments of ~₦16,420**
  (last installment adjusts). 15% interest is inside the total.
- **Partial payments welcome any time** (₦1,000 / ₦5,000 / next
  installment / pay all) and count toward the oldest installment.
- **Collectors only come after a missed installment** (no pay or
  short pay by its due day) and **leave immediately when arrears are
  caught up**. Paying in parts, on time, never brings them.
- Missed money carries **+3% late interest on the arrears** each
  morning. Seizure only after **two missed installments**, once a day.
- The shark never visits uninvited: he advertises when money is low,
  the player presses LOAN and rings him.

Installment check vs earnings: the ₦20k loan's ₦5,750/day is covered
by lean-base net (₦5,956/day) but not lean-slow (₦3,413/day) — a
small loan is survivable, a big loan (₦16,420/day) needs a full shop
trading well. That is the intended risk curve.
