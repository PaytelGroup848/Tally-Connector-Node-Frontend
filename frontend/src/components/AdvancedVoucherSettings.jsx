import { useRef, useState } from "react";

import { SearchableDropdown } from "./SearchableDropdown";
import { findLedgerGstin, findPartyStateInfo } from "../utils/partyLookups";

export const advancedVoucherTabs = [
    "Consignee Details / Ship To",
    "Dispatch Details",
    "Order Details",
  ];

export const advancedVoucherFieldNames = [
    "supplierName",
    "supplierCountry",
    "supplierState",
    "registrationType",
    "postalCode",
    "gstinUin",
    "address",
    "consigneeName",
    "consigneeCountry",
    "consigneeState",
    "consigneePostalCode",
    "consigneeGstinUin",
    "consigneeAddress",
    "dispatchFrom",
    "dispatchThrough",
    "vehicleNo",
    "dispatchDocNo",
    "dispatchDate",
    "orderNo",
    "orderDate",
    "termsOfDelivery",
  ];

export function VoucherField({
    label,
    placeholder,
    name,
    formName = name,
    search = false,
    type,
    className = "",
  }) {
    const inputType =
      type || (name.toLowerCase().endsWith("date") ? "date" : "text");

    return (
      <label className={`relative block min-w-0 ${className}`}>
        <span className="absolute -top-[7px] left-3 z-10 bg-white px-1.5 text-[11px] leading-none text-slate-600">
          {label}
        </span>
        <div className="relative">
          <input
            name={formName}
            type={inputType}
            placeholder={placeholder}
            className="h-9 w-full rounded-md border border-slate-300 bg-white px-2.5 pr-9 text-xs text-slate-700 outline-none placeholder:text-slate-500 focus:border-green-600 focus:ring-1 focus:ring-green-100"
          />
          {search && (
            <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-sm text-slate-400">
              ⌕
            </span>
          )}
        </div>
      </label>
    );
  }

export function AdvancedVoucherContent({ activeTab, consigneeNameProps }) {
    const fields = {
      "Consignee Details / Ship To": [
        ["consigneeName", "Consignee Name", "Consignee Name", true],
        ["consigneeCountry", "Consignee Country", "Country", false],
        ["consigneeState", "Consignee State", "State", false],
        ["consigneePostalCode", "Postal Code", "Postal Code", false],
        ["consigneeGstinUin", "GSTIN/UIN", "GSTIN/UIN", false],
        ["consigneeAddress", "Address", "Address", false],
      ],
      "Dispatch Details": [
        ["dispatchFrom", "Dispatch From", "Dispatch From", true],
        ["dispatchThrough", "Dispatch Through", "Dispatch Through", false],
        ["vehicleNo", "Vehicle Number", "Vehicle Number", false],
        ["dispatchDocNo", "Dispatch Document No", "Document No", false],
        ["dispatchDate", "Dispatch Date", "Dispatch Date", false],
      ],
      "Order Details": [
        ["orderNo", "Order No", "Order No", false],
        ["orderDate", "Order Date", "Order Date", false],
        ["termsOfDelivery", "Terms Of Delivery", "Terms Of Delivery", false],
      ],
    };

    return (
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {fields[activeTab].map(([name, label, placeholder, search]) => {
          if (name === "consigneeName" && consigneeNameProps) {
            return (
              <label key={name} className="relative block min-w-0">
                <span className="absolute -top-[7px] left-3 z-10 bg-white px-1.5 text-[11px] leading-none text-slate-600">
                  {label}
                </span>
                <SearchableDropdown
                  name="consigneeName"
                  label="consignees"
                  placeholder="Select Consignee"
                  options={consigneeNameProps.options}
                  {...consigneeNameProps.dropdownProps}
                  loading={consigneeNameProps.loading}
                  value={consigneeNameProps.value}
                  resetToken={consigneeNameProps.resetToken}
                  onSelect={consigneeNameProps.onSelect}
                  onOptionSelect={consigneeNameProps.onOptionSelect}
                  onClear={consigneeNameProps.onClear}
                />
              </label>
            );
          }

          return (
            <VoucherField
              key={name}
              name={name}
              formName={name === "orderDate" ? "advancedOrderDate" : name}
              label={label}
              placeholder={placeholder}
              search={search}
              className={
                name.includes("Address") || name === "termsOfDelivery"
                  ? "md:col-span-2 xl:col-span-3"
                  : ""
              }
            />
          );
        })}
      </div>
    );
  }

export function AdvancedVoucherSettings({ consigneePartyProps = {} }) {
    const [activeTab, setActiveTab] = useState(advancedVoucherTabs[0]);
    const [consigneeName, setConsigneeName] = useState("");
    const containerRef = useRef(null);

    const {
      options = [],
      dropdownProps = {},
      loading = false,
      resetToken = 0,
      ledgers = [],
      customers = [],
      suppliers = [],
    } = consigneePartyProps;

    // The consignee fields stay uncontrolled (they submit through FormData),
    // so once a consignee is picked we write the party details straight to the
    // matching inputs.
    const setConsigneeField = (fieldName, value) => {
      const input = containerRef.current?.querySelector(
        `[name="${fieldName}"]`,
      );
      if (input) input.value = value || "";
    };

    const applyConsigneeDetails = (party) => {
      const partyRecords = [...customers, ...suppliers];
      const info = findPartyStateInfo(ledgers, partyRecords, party);
      const gstin = findLedgerGstin(ledgers, partyRecords, party);

      setConsigneeField("consigneeCountry", info.country || "India");
      setConsigneeField("consigneeState", info.state);
      setConsigneeField("consigneePostalCode", info.postalCode);
      setConsigneeField("consigneeGstinUin", gstin);
      setConsigneeField("consigneeAddress", info.address);
    };

    const clearConsigneeDetails = () => {
      [
        "consigneeCountry",
        "consigneeState",
        "consigneePostalCode",
        "consigneeGstinUin",
        "consigneeAddress",
      ].forEach((fieldName) => setConsigneeField(fieldName, ""));
    };

    const consigneeNameProps = {
      options,
      dropdownProps,
      loading,
      resetToken,
      value: consigneeName,
      onSelect: setConsigneeName,
      onOptionSelect: (option) => {
        const party =
          typeof option === "string"
            ? option
            : option?.name ||
              option?.partyName ||
              option?.ledgerName ||
              option?.displayName ||
              "";
        applyConsigneeDetails(party);
      },
      onClear: () => {
        setConsigneeName("");
        clearConsigneeDetails();
      },
    };

    return (
      <details className="group rounded-md bg-white" ref={containerRef}>
        <summary className="flex cursor-pointer list-none items-center justify-between border-b border-slate-100 px-4 py-3 text-sm font-medium text-slate-800">
          Advanced Settings
          <span className="text-lg leading-none transition group-open:rotate-90">
            ›
          </span>
        </summary>
        <div className="p-3">
          <div className="mb-4 flex flex-wrap gap-x-8 gap-y-2 border-b border-slate-200 px-2">
            {advancedVoucherTabs.map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setActiveTab(tab)}
                className={`border-b-2 pb-2 text-xs transition ${activeTab === tab ? "border-sky-500 font-semibold text-sky-500" : "border-transparent text-slate-600 hover:text-slate-900"}`}
              >
                {tab}
              </button>
            ))}
          </div>
          {advancedVoucherTabs.map((tab) => (
            <div
              key={tab}
              className={activeTab === tab ? "" : "hidden"}
              aria-hidden={activeTab !== tab}
            >
              <AdvancedVoucherContent
                activeTab={tab}
                consigneeNameProps={consigneeNameProps}
              />
            </div>
          ))}
        </div>
      </details>
    );
  }
