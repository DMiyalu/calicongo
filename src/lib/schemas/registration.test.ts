import { describe, expect, it } from "vitest";
import { drcPhone } from "./registration";

describe("drcPhone", () => {
  it.each(["810000001", "991234567", "81 000 0001"])("accepte %s", (value) =>
    expect(drcPhone.safeParse(value).success).toBe(true),
  );

  it.each(["0810000001", "710000001", "81000000", "8100000011", "abcdefghi"])(
    "refuse %s",
    (value) => expect(drcPhone.safeParse(value).success).toBe(false),
  );
});
