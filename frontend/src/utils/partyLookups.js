import { getDisplayValue } from "./stockLookups";

export const getVoucherValue = (voucher, keys) => {
      const normalizedKeys = keys.map((key) =>
        key.toLowerCase().replace(/[^a-z0-9]/g, ""),
      );

      const findNormalizedValue = (entry) => {
        if (!entry || typeof entry !== "object") {
          return "";
        }

        const matchingKey = Object.keys(entry).find((key) =>
          normalizedKeys.includes(key.toLowerCase().replace(/[^a-z0-9]/g, "")),
        );

        if (!matchingKey) {
          return "";
        }

        const value = entry[matchingKey];

        if (value && typeof value === "object") {
          return getDisplayValue(value, [
            "name",
            "partyName",
            "partyLedger",
            "ledgerName",
            "displayName",
            "value",
          ]);
        }

        return String(value ?? "").trim();
      };

      const candidates = [
        voucher,
        voucher?.payload,
        voucher?.data,
        voucher?.voucher,
        voucher?.payload?.data,
        voucher?.payload?.voucher,
      ];

      return candidates.map(findNormalizedValue).find(Boolean) || "";
    };

export const findVoucherNumberForParty = (vouchers, party) => {
      const normalizeParty = (value) =>
        String(value || "")
          .toLowerCase()
          .replace(/\s+/g, " ")
          .trim();

      const selectedPartyValue = normalizeParty(party);

      const matchingVoucher = vouchers.find(
        (voucher) =>
          normalizeParty(
            getVoucherValue(voucher, [
              "partyLedger",
              "party ledger",
              "partyName",
              "ledgerName",
              "party",
              "customerName",
            ]),
          ) === selectedPartyValue,
      );

      return matchingVoucher
        ? getVoucherValue(matchingVoucher, [
            "voucherNumber",
            "voucherNo",
            "voucher no",
            "voucher_no",
            "number",
          ])
        : "";
    };

const normalizePartyKey = (value) =>
      String(value || "")
        .toLowerCase()
        .replace(/\s+/g, " ")
        .trim();

const findPartyRecord = (ledgers, customers, party) => {
      const selectedPartyValue = normalizePartyKey(party);

      if (!selectedPartyValue) return null;

      const matchingLedger = (ledgers || []).find(
        (ledger) =>
          normalizePartyKey(
            getDisplayValue(ledger, [
              "ledgerName",
              "name",
              "displayName",
              "partyName",
            ]),
          ) === selectedPartyValue,
      );

      if (matchingLedger) return matchingLedger;

      const matchingCustomer = (customers || []).find(
        (customer) =>
          normalizePartyKey(
            getDisplayValue(customer, [
              "name",
              "customerName",
              "partyName",
              "ledgerName",
              "displayName",
            ]),
          ) === selectedPartyValue,
      );

      return matchingCustomer || null;
    };

export const findLedgerGstin = (ledgers, customers, party) => {
      const record = findPartyRecord(ledgers, customers, party);

      if (!record) return "";

      const gstin =
        record.gstin ||
        record.GSTIN ||
        record.gstNo ||
        record.raw?.gstin ||
        "";

      return String(gstin || "").trim();
    };

const PARTY_LOCATION_KEYS = {
      stateCode: ["statecode", "gststatecode", "stateid"],
      state: [
        "state",
        "statename",
        "gststate",
        "ledgerstate",
        "partystate",
        "registrationstate",
      ],
      postalCode: ["pincode", "postalcode", "zipcode", "zip", "pin"],
      address: [
        "postaladdress",
        "address",
        "billingaddress",
        "ledgeraddress",
        "streetaddress",
      ],
      country: ["country", "countryname"],
    };

const collectPartyLocationValues = (record) => {
      const bag = {
        stateCode: [],
        state: [],
        postalCode: [],
        address: [],
        country: [],
      };
      const seen = new Set();

      const visit = (node, depth) => {
        if (!node || typeof node !== "object" || depth > 4 || seen.has(node)) {
          return;
        }

        seen.add(node);

        if (Array.isArray(node)) {
          node.forEach((item) => visit(item, depth + 1));
          return;
        }

        for (const [key, value] of Object.entries(node)) {
          const normalized = String(key)
            .replace(/[^a-z0-9]/gi, "")
            .toLowerCase();

          if (typeof value === "string" || typeof value === "number") {
            const text = String(value).trim();

            if (text) {
              for (const [group, keys] of Object.entries(PARTY_LOCATION_KEYS)) {
                if (keys.includes(normalized)) bag[group].push(text);
              }
            }
          }

          if (value && typeof value === "object") visit(value, depth + 1);
        }
      };

      visit(record, 0);

      return bag;
    };

export const findPartyStateInfo = (ledgers, customers, party) => {
      const record = findPartyRecord(ledgers, customers, party);

      if (!record) {
        return {
          stateCode: "",
          state: "",
          postalCode: "",
          address: "",
          country: "",
        };
      }

      const values = collectPartyLocationValues(record);

      return {
        stateCode: values.stateCode.find((value) => /^\d{1,2}$/.test(value)) || "",
        state:
          values.state.find(
            (value) => value.length > 1 && !/^\d+$/.test(value),
          ) || "",
        postalCode:
          values.postalCode.find((value) => /^\d{6}$/.test(value)) || "",
        address: values.address.find((value) => value.length > 1) || "",
        country:
          values.country.find(
            (value) => value.length > 1 && !/^\d+$/.test(value),
          ) || "",
      };
    };
