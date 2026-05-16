import React from "react";
import { NotificationType } from "../api/notificationApi";
import Log from "../utils/logger";

interface Props {
  value: NotificationType | undefined;
  onChange: (type: NotificationType | undefined) => void;
}

const filterOptions = [
  { label: "All", value: "" },
  { label: "🏆 Placement", value: "Placement" },
  { label: "📋 Result", value: "Result" },
  { label: "🎉 Event", value: "Event" },
];

const TypeFilter: React.FC<Props> = ({ value, onChange }) => {
  const handleClick = (val: string) => {
    const chosen = val === "" ? undefined : (val as NotificationType);
    Log("debug", "component", `filter changed to: ${chosen || "all"}`);
    onChange(chosen);
  };

  return (
    <div className="type-filter">
      <span className="filter-label">Filter:</span>
      {filterOptions.map((opt) => {
        const isSelected = (value ?? "") === opt.value;
        return (
          <button
            key={opt.value}
            className={`filter-btn ${isSelected ? "selected" : ""}`}
            onClick={() => handleClick(opt.value)}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
};

export default TypeFilter;
