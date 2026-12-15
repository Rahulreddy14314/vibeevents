import { jsPDF } from "jspdf";
import { APP_CONFIG } from "@/lib/config";
import { formatDate, formatTime } from "@/lib/utils";
import type { ApplicationWithRelations } from "@/types/database";

export function downloadApplicationPdf(app: ApplicationWithRelations) {
  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const event = app.events;
  const pageWidth = doc.internal.pageSize.getWidth();

  // Editorial monochrome header band
  doc.setFillColor(11, 11, 11);
  doc.rect(0, 0, pageWidth, 104, "F");

  doc.setTextColor(168, 168, 168);
  doc.setFontSize(9);
  doc.text(`${APP_CONFIG.name.toUpperCase()} / APPLICATION DOSSIER`, 40, 34);

  doc.setTextColor(245, 244, 240);
  doc.setFontSize(20);
  doc.text(event?.title ?? "Event Application", 40, 62);

  doc.setTextColor(168, 168, 168);
  doc.setFontSize(10);
  doc.text(
    `STATUS: ${app.status.toUpperCase()}   /   ID: ${app.id.slice(0, 8).toUpperCase()}`,
    40,
    84
  );

  let y = 136;
  const addSection = (title: string) => {
    doc.setFontSize(10);
    doc.setTextColor(11, 11, 11);
    doc.text(title.toUpperCase(), 40, y);
    y += 8;
    doc.setDrawColor(217, 215, 210);
    doc.line(40, y, pageWidth - 40, y);
    y += 18;
  };

  const addRow = (label: string, value: string) => {
    if (y > 760) {
      doc.addPage();
      y = 50;
    }
    doc.setFontSize(9);
    doc.setTextColor(107, 107, 107);
    doc.text(label, 40, y);
    doc.setFontSize(10);
    doc.setTextColor(11, 11, 11);
    const wrapped = doc.splitTextToSize(value || "—", pageWidth - 200);
    doc.text(wrapped, 175, y);
    y += Math.max(18, wrapped.length * 14);
  };

  addSection("01 / Applicant");
  addRow("Full Name", app.full_name);
  addRow("Email", app.email);
  addRow("Phone / WhatsApp", `${app.phone} / ${app.whatsapp}`);
  addRow("DOB / Gender", `${formatDate(app.dob)} / ${app.gender}`);
  addRow("City", app.city);

  y += 8;
  addSection("02 / Academic & Emergency");
  addRow("College", app.college);
  addRow("Course & Year", `${app.course} (${app.year_of_study})`);
  addRow("Roll Number", app.roll_no);
  addRow(
    "Emergency Contact",
    `${app.emergency_name} (${app.emergency_relation}) / ${app.emergency_phone}`
  );

  y += 8;
  addSection("03 / Shifts & Role");
  if (app.assigned_role) {
    addRow("Assigned Role", app.assigned_role.name);
  }
  addRow("T-Shirt / Dietary", `${app.tshirt_size} / ${app.dietary}`);
  const daySummary = (app.application_days ?? [])
    .map((d) => {
      const ed = d.event_days;
      if (!ed) return d.status;
      return `${ed.label} (${formatDate(ed.day_date)}, Call ${formatTime(ed.call_time)}) [${d.status}]`;
    })
    .join("\n");
  addRow("Selected Days", daySummary || "—");
  addRow("Skills", (app.skills ?? []).join(", "));
  addRow("Statement", app.why_volunteer);
  if (app.prior_experience) addRow("Prior Experience", app.prior_experience);
  if (app.medical_notes) addRow("Medical Notes", app.medical_notes);

  y += 8;
  addSection("04 / Acknowledgement");
  addRow("E-Signature", app.e_signature);
  addRow("Submitted", formatDate(app.created_at));

  doc.save(
    `${APP_CONFIG.name.toLowerCase().replace(/\s+/g, "-")}-${event?.slug ?? "application"}-${app.id.slice(0, 6)}.pdf`
  );
}
