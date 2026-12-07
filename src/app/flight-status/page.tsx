import type { Metadata } from "next";
import { Icon } from "@/components/Icon";
import { FlightStatusForm } from "@/components/FlightStatusForm";

export const metadata: Metadata = {
  title: "Flight status",
  description: "Check a flight by number or airport pair where a flight-data connection is configured.",
};

export const dynamic = "force-dynamic";

export default function FlightStatusPage() {
  const configured = Boolean(process.env.AVIATIONSTACK_ACCESS_KEY);

  return (
    <div className="provider-page">
      <section className="provider-page__head">
        <div className="shell">
          <p className="w-eyebrow">
            <Icon name="plane" size={14} />
            Flight status · Aviationstack data
          </p>
          <h1>Flight status</h1>
          <p className="provider-page__lede">
            Check status by flight number, or list flights between two airports. Results come directly from the Aviationstack flight data service.
          </p>
        </div>
      </section>

      <section className="provider-page__group">
        <div className="shell">
          {configured ? (
            <FlightStatusForm />
          ) : (
            <div className="flight-status__notice" role="status">
              <Icon name="alert" size={18} />
              <div>
                <h2>Live flight status is not configured yet.</h2>
                <p>
                  There is no Aviationstack access key on the server, so this page shows no flight data. To turn it on, add{" "}
                  <code>AVIATIONSTACK_ACCESS_KEY</code> to the server environment.
                </p>
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
