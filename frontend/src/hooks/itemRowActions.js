import { createEmptyItemRow } from "../utils/voucherHelpers";

export function createItemRowActions({
  stockItems,
  setItemRows,
  setClearToken,
  findStockRate,
  findStockQuantity,
  findStockUnits,
  findStockHsnCode,
  findStockGstRate,
  defaultTaxInclusive = false,
}) {
  const updateItemRow = (rowId, field, value) => {
    setItemRows((currentRows) =>
      currentRows.map((row) =>
        row.id === rowId
          ? {
              ...row,
              [field]: value,
            }
          : row,
      ),
    );
  };

  const updateItemRowValues = (rowId, changes) => {
    setItemRows((currentRows) =>
      currentRows.map((row) =>
        row.id === rowId
          ? {
              ...row,
              ...changes,
            }
          : row,
      ),
    );
  };

  const handleItemSelect = (rowId, itemName) => {
    // 1. Pehle stockItems me se wo pura item object dhundo
    const selectedItem = stockItems.find(
      (item) =>
        item.name === itemName ||
        item.itemName === itemName ||
        item.item === itemName,
    );

    if (!selectedItem) {
      // Agar kisi wajah se item nahi mila, toh basic update karo
      updateItemRowValues(rowId, { item: itemName });
      return;
    }

    const raw = selectedItem.raw || {};

    // Quantity live value hai (Sales/Purchase sync se update hoti hai), isliye
    // top-level field ko priority do — raw sirf fallback hai.
    const quantity = selectedItem.quantity ?? raw.quantity ?? "0";
    const rate = selectedItem.rate ?? raw.rate ?? "";
    const units = selectedItem.unit || raw.unit || raw.units || "";
    const hsnCode = selectedItem.hsn || raw.hsnCode || "";
    const godown = selectedItem.godown || raw.godown || "";

    let gstRate = selectedItem.gstRate || raw.gstRate || "18";
    gstRate = String(gstRate).replace(/%/g, "").trim();

    updateItemRowValues(rowId, {
      item: itemName,
      quantity: String(quantity),
      rate: String(rate),
      units: units,
      hsnCode: hsnCode,
      gstRate: gstRate,
      godown: godown,
    });
  };

  const addItemRow = () => {
    setItemRows((currentRows) => [
      ...currentRows,
      createEmptyItemRow({ taxInclusive: defaultTaxInclusive }),
    ]);
  };

  const clearItemRow = (rowId) => {
    setItemRows((currentRows) =>
      currentRows.map((row) =>
        row.id === rowId
          ? {
              ...row,
              item: "",
              quantity: "0",
              rate: "",
              units: "",
              discount: "0",
              hsnCode: "",
              godown: "",
              description: "",
              gstRate: "18",
              taxInclusive: defaultTaxInclusive,
              taxMode: defaultTaxInclusive ? "included" : "excluded",
            }
          : row,
      ),
    );
  };

  const deleteItemRow = (rowId) => {
    setItemRows((currentRows) => {
      if (currentRows.length === 1) {
        return [
          {
            ...currentRows[0],
            item: "",
            quantity: "0",
            rate: "",
            units: "",
            discount: "0",
            hsnCode: "",
            godown: "",
            description: "",
            gstRate: "18",
            taxInclusive: defaultTaxInclusive,
            taxMode: defaultTaxInclusive ? "included" : "excluded",
          },
        ];
      }

      return currentRows.filter((row) => row.id !== rowId);
    });
  };

  const resetItemRows = () => {
    setItemRows([createEmptyItemRow({ taxInclusive: defaultTaxInclusive })]);

    setClearToken((token) => token + 1);
  };

  return {
    updateItemRow,
    updateItemRowValues,
    handleItemSelect,
    addItemRow,
    clearItemRow,
    deleteItemRow,
    resetItemRows,
  };
}
