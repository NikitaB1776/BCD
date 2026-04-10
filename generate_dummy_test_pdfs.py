from pathlib import Path
from reportlab.lib.pagesizes import A4
from reportlab.pdfgen import canvas

OUTPUT_DIR = Path(r"e:\\Breast_Cancer_Detection\\frontend\\public\\test-pdfs")
OUTPUT_DIR.mkdir(parents=True, exist_ok=True)

REPORTS = {
    "sample-benign-report.pdf": {
        "radius_mean": 13.54,
        "texture_mean": 14.36,
        "perimeter_mean": 87.46,
        "area_mean": 566.3,
        "smoothness_mean": 0.09779,
        "compactness_mean": 0.08129,
        "concavity_mean": 0.06664,
        "concave points_mean": 0.04781,
        "symmetry_mean": 0.1885,
        "fractal_dimension_mean": 0.05766,
        "radius_se": 0.2699,
        "texture_se": 0.7886,
        "perimeter_se": 2.058,
        "area_se": 23.56,
        "radius_worst": 15.11,
        "texture_worst": 19.26,
        "perimeter_worst": 99.7,
        "area_worst": 711.2,
    },
    "sample-malignant-report.pdf": {
        "radius_mean": 17.99,
        "texture_mean": 10.38,
        "perimeter_mean": 122.8,
        "area_mean": 1001,
        "smoothness_mean": 0.1184,
        "compactness_mean": 0.2776,
        "concavity_mean": 0.3001,
        "concave points_mean": 0.1471,
        "symmetry_mean": 0.2419,
        "fractal_dimension_mean": 0.07871,
        "radius_se": 1.095,
        "texture_se": 0.9053,
        "perimeter_se": 8.589,
        "area_se": 153.4,
        "radius_worst": 25.38,
        "texture_worst": 17.33,
        "perimeter_worst": 184.6,
        "area_worst": 2019,
    },
}

for filename, values in REPORTS.items():
    output_file = OUTPUT_DIR / filename
    pdf = canvas.Canvas(str(output_file), pagesize=A4)
    width, height = A4

    y = height - 72
    # Header
    pdf.setFont("Helvetica-Bold", 18)
    pdf.drawString(72, y, "Breast Care Clinical Laboratory Report")

    y -= 40
    pdf.setFont("Helvetica-Bold", 12)
    pdf.drawString(72, y, "Patient Information:")
    pdf.setFont("Helvetica", 10)
    pdf.drawString(72, y - 15, "Patient ID: 9023412")
    pdf.drawString(72, y - 30, "Report Date: October 14, 2025")
    pdf.drawString(72, y - 45, "Specimen: Fine Needle Aspirate (FNA)")
    
    y -= 80
    pdf.setFont("Helvetica-Bold", 12)
    pdf.drawString(72, y, "Diagnosis Data Summary")
    pdf.setFont("Helvetica", 10)
    pdf.drawString(72, y - 15, "The following biometric features were computed from a digitized image of a fine needle")
    pdf.drawString(72, y - 30, "aspirate (FNA) of a breast mass. The measurements detail the characteristics of the cell")
    pdf.drawString(72, y - 45, "nuclei present in the image.")

    y -= 80
    pdf.setFont("Helvetica-Bold", 12)
    pdf.drawString(72, y, "Clinical Measurements")

    y -= 25
    pdf.setFont("Helvetica", 10)
    for key, value in values.items():
        pdf.drawString(72, y, f"{key}: {value}")
        y -= 16

        if y < 72:
            pdf.showPage()
            y = height - 72
            pdf.setFont("Helvetica", 10)

    pdf.save()

print(f"Generated {len(REPORTS)} PDFs in {OUTPUT_DIR}")
