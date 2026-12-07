"use client";

import { useState } from "react";
import { Icon } from "./Icon";

type Day = { title: string; detail: string };

export default function ItineraryDays({ days }: { days: Day[] }) {
  const [open, setOpen] = useState(0);

  return (
    <div className="itinerary">
      {days.map((day, index) => {
        const isOpen = open === index;
        return (
          <div className="itin-day" key={day.title}>
            <button
              type="button"
              className="itin-day__head"
              aria-expanded={isOpen}
              aria-controls={`itin-day-${index}`}
              onClick={() => setOpen(isOpen ? -1 : index)}
            >
              <span className="dot" aria-hidden="true" />
              {day.title}
              <span className={`chev${isOpen ? " is-open" : ""}`}>
                <Icon name="chevron" size={18} />
              </span>
            </button>
            {isOpen && (
              <p id={`itin-day-${index}`} className="itin-day__body">
                {day.detail}
              </p>
            )}
          </div>
        );
      })}
    </div>
  );
}
