import os
import json
import uuid
import random
from datetime import datetime, timedelta
from typing import List, Dict, Any

from flask import Flask, render_template, request, redirect, url_for, session, flash, jsonify
from flask_sqlalchemy import SQLAlchemy
from sqlalchemy import func

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DB_PATH = os.path.join(BASE_DIR, 'registry.db')
DIRECTORY_PATH = os.path.join(BASE_DIR, 'DoctorDirectory.json')

app = Flask(__name__)
app.config['SECRET_KEY'] = os.environ.get('SECRET_KEY', 'dev-secret-key-change-me')
app.config['SQLALCHEMY_DATABASE_URI'] = f'sqlite:///{DB_PATH}'
app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False

# Make datetime available in templates
app.jinja_env.globals['datetime'] = datetime

db = SQLAlchemy(app)


# -------------- Models --------------
class Doctor(db.Model):
    __tablename__ = 'doctors'
    id = db.Column(db.Integer, primary_key=True)
    medical_id = db.Column(db.String(128), unique=True, nullable=False)
    last_name = db.Column(db.String(128), nullable=False)
    hospital = db.Column(db.String(256), nullable=False)
    region = db.Column(db.String(128), nullable=False)
    email = db.Column(db.String(256), nullable=True)
    verified = db.Column(db.Boolean, default=False, nullable=False)

    def display_name(self) -> str:
        return f"Dr. {self.last_name}"


class PatientCase(db.Model):
    __tablename__ = 'patient_cases'
    id = db.Column(db.String(36), primary_key=True)  # UUID
    doctor_id = db.Column(db.Integer, db.ForeignKey('doctors.id'), nullable=False)
    age_range = db.Column(db.String(32), nullable=False)
    sex = db.Column(db.String(16), nullable=False)
    cancer_subtype = db.Column(db.String(128), nullable=False)
    genomic_variants_json = db.Column(db.Text, nullable=False)  # JSON list
    treatments_json = db.Column(db.Text, nullable=False)  # JSON list of dicts
    resistance_flags = db.Column(db.Boolean, default=False, nullable=False)
    notes = db.Column(db.String(512), nullable=True)
    admission_dates_json = db.Column(db.Text, nullable=True)  # JSON list of ISO dates
    charts_json = db.Column(db.Text, nullable=True)  # optional time series data
    region = db.Column(db.String(128), nullable=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow, nullable=False)

    # denormalized short text outcome to make search easy
    outcome_text = db.Column(db.String(64), nullable=True)

    doctor = db.relationship('Doctor', backref='patient_cases')

    @property
    def genomic_variants(self) -> List[str]:
        try:
            return json.loads(self.genomic_variants_json)
        except Exception:
            return []

    @property
    def treatments(self) -> List[Dict[str, Any]]:
        try:
            return json.loads(self.treatments_json)
        except Exception:
            return []


class Notification(db.Model):
    __tablename__ = 'notifications'
    id = db.Column(db.Integer, primary_key=True)
    doctor_id = db.Column(db.Integer, db.ForeignKey('doctors.id'), nullable=False)
    title = db.Column(db.String(256), nullable=False)
    body = db.Column(db.String(1024), nullable=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow, nullable=False)
    is_read = db.Column(db.Boolean, default=False, nullable=False)


class Message(db.Model):
    __tablename__ = 'messages'
    id = db.Column(db.Integer, primary_key=True)
    from_doctor_id = db.Column(db.Integer, db.ForeignKey('doctors.id'), nullable=False)
    to_doctor_id = db.Column(db.Integer, db.ForeignKey('doctors.id'), nullable=False)
    body = db.Column(db.String(2000), nullable=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow, nullable=False)


# -------------- Utilities --------------
AGE_RANGES = ["0-9", "10-19", "20-29", "30-39", "40-49", "50-59", "60-69", "70-79", "80+"]
SEXES = ["Male", "Female"]
CANCER_SUBTYPES = ["Hodgkin's lymphoma", "Non-Hodgkin's lymphoma"]
GENE_VARIANTS = [
    "BRAF_V600E", "TP53_R273H", "MYD88_L265P", "EZH2_Y641N", "IDH2_R140Q",
    "CARD11_G123S", "CREBBP_K558N", "STAT6_D419G", "TNFAIP3_del", "CXCR4_S338X"
]
DRUGS = [
    "R-CHOP", "ABVD", "Brentuximab Vedotin", "Ibrutinib", "Rituximab", "Lenalidomide",
    "Bendamustine", "CAR-T", "Pembrolizumab", "Acalabrutinib"
]
OUTCOMES = ["response", "stable", "progression"]
REGIONS = ["North America", "Europe", "Asia", "South America", "Africa", "Oceania"]


def load_directory() -> List[Dict[str, Any]]:
    if not os.path.exists(DIRECTORY_PATH):
        return []
    with open(DIRECTORY_PATH, 'r') as f:
        return json.load(f)


def find_doctor_in_directory(medical_id: str, hospital: str, region: str) -> Dict[str, Any] | None:
    directory = load_directory()
    for doc in directory:
        if (
            doc.get('medical_id') == medical_id.strip() and
            doc.get('hospital').lower().strip() == hospital.lower().strip() and
            doc.get('region').lower().strip() == region.lower().strip()
        ):
            return doc
    return None


def seed_initial_data():
    # Seed mock directory if missing
    if not os.path.exists(DIRECTORY_PATH):
        sample_directory = [
            {"medical_id": "MD-1001", "last_name": "Patel", "hospital": "Global Cancer Center", "region": "North America", "email": "patel@example.org"},
            {"medical_id": "MD-1002", "last_name": "Garcia", "hospital": "St. Mary Hospital", "region": "Europe", "email": "garcia@example.org"},
            {"medical_id": "MD-1003", "last_name": "Wang", "hospital": "Beijing Oncology Institute", "region": "Asia", "email": "wang@example.org"},
            {"medical_id": "MD-1004", "last_name": "Okafor", "hospital": "Lagos Medical Center", "region": "Africa", "email": "okafor@example.org"},
            {"medical_id": "MD-1005", "last_name": "Silva", "hospital": "Sao Paulo Oncology Clinic", "region": "South America", "email": "silva@example.org"},
            {"medical_id": "MD-1006", "last_name": "Smith", "hospital": "Sydney Cancer Institute", "region": "Oceania", "email": "smith@example.org"}
        ]
        with open(DIRECTORY_PATH, 'w') as f:
            json.dump(sample_directory, f, indent=2)

    # Ensure database tables exist
    db.create_all()

    # If no doctors in DB, import from directory as unverified entries
    if Doctor.query.count() == 0:
        for entry in load_directory():
            doc = Doctor(
                medical_id=entry['medical_id'],
                last_name=entry['last_name'],
                hospital=entry['hospital'],
                region=entry['region'],
                email=entry.get('email'),
                verified=False
            )
            db.session.add(doc)
        db.session.commit()

    # If no patient cases, generate fake data focused on lymphoma
    if PatientCase.query.count() == 0:
        random.seed(42)
        doctors = Doctor.query.all()
        for doc in doctors:
            for _ in range(random.randint(5, 14)):
                subtype = random.choice(CANCER_SUBTYPES)
                age_range = random.choice(AGE_RANGES)
                sex = random.choice(SEXES)
                variants = random.sample(GENE_VARIANTS, k=random.randint(1, 4))
                start_date = datetime.utcnow() - timedelta(days=random.randint(30, 900))
                end_date = start_date + timedelta(days=random.randint(30, 240))
                drug = random.choice(DRUGS)
                outcome = random.choices(OUTCOMES, weights=[0.5, 0.3, 0.2])[0]
                treatments = [{
                    "drug_name": drug,
                    "start_date": start_date.date().isoformat(),
                    "end_date": end_date.date().isoformat(),
                    "outcome": outcome
                }]
                resistance = True if outcome == "progression" and random.random() < 0.6 else False
                admission_dates = [
                    (start_date - timedelta(days=7)).date().isoformat(),
                    start_date.date().isoformat(),
                ]
                charts = {
                    "timeline_days": list(range(0, 181, 30)),
                    "tumor_burden": [max(0, 100 - i * random.randint(5, 15)) for i in range(0, 7)]
                }
                case = PatientCase(
                    id=str(uuid.uuid4()),
                    doctor_id=doc.id,
                    age_range=age_range,
                    sex=sex,
                    cancer_subtype=subtype,
                    genomic_variants_json=json.dumps(variants),
                    treatments_json=json.dumps(treatments),
                    resistance_flags=resistance,
                    notes=f"{subtype} managed with {drug}.",
                    admission_dates_json=json.dumps(admission_dates),
                    charts_json=json.dumps(charts),
                    region=doc.region,
                    outcome_text=outcome
                )
                db.session.add(case)
        db.session.commit()

        # Add a few notifications for flavor
        for doc in Doctor.query.limit(3).all():
            notif = Notification(
                doctor_id=doc.id,
                title="AI Insights Ready",
                body="New outcome predictions are available based on your recent case uploads.",
            )
            db.session.add(notif)
        db.session.commit()


# -------------- Auth helpers --------------

def current_doctor() -> Doctor | None:
    doctor_id = session.get('doctor_id')
    if not doctor_id:
        return None
    return Doctor.query.get(doctor_id)


def login_required(view_func):
    from functools import wraps

    @wraps(view_func)
    def wrapper(*args, **kwargs):
        if not current_doctor():
            return redirect(url_for('login'))
        return view_func(*args, **kwargs)

    return wrapper


# -------------- Routes --------------
@app.route('/')
def index():
    return redirect(url_for('login'))


@app.route('/login', methods=['GET', 'POST'])
def login():
    if request.method == 'POST':
        medical_id = request.form.get('medical_id', '').strip()
        hospital = request.form.get('hospital', '').strip()
        region = request.form.get('region', '').strip()
        email = request.form.get('email', '').strip()
        password_or_code = request.form.get('password', '').strip()

        if not medical_id or not hospital or not region:
            flash('Medical ID, Hospital/Clinic, and Region are required.')
            return redirect(url_for('login'))

        # Store in session for verification step
        session['pending_login'] = {
            'medical_id': medical_id,
            'hospital': hospital,
            'region': region,
            'email': email,
            'password_or_code': password_or_code,
        }
        return redirect(url_for('verify'))

    return render_template('login.html', regions=REGIONS)


@app.route('/verify')
def verify():
    # Simulate verification with a partner directory
    pending = session.get('pending_login')
    if not pending:
        return redirect(url_for('login'))

    directory_match = find_doctor_in_directory(
        pending['medical_id'], pending['hospital'], pending['region']
    )

    verified = directory_match is not None

    doctor = Doctor.query.filter_by(medical_id=pending['medical_id']).first()
    if not doctor:
        # create a new doctor if not preloaded
        last_name = directory_match['last_name'] if directory_match else f"{pending['medical_id']}"
        doctor = Doctor(
            medical_id=pending['medical_id'],
            last_name=last_name,
            hospital=pending['hospital'],
            region=pending['region'],
            email=pending.get('email') or (directory_match.get('email') if directory_match else None),
            verified=verified,
        )
        db.session.add(doctor)
        db.session.commit()
    else:
        # update
        doctor.hospital = pending['hospital']
        doctor.region = pending['region']
        doctor.email = pending.get('email') or doctor.email
        doctor.verified = verified
        db.session.commit()

    session['doctor_id'] = doctor.id

    return render_template('verify.html', verified=verified, partner_name='IQVIA OneKey')


@app.route('/logout')
def logout():
    session.clear()
    flash('You have been logged out.')
    return redirect(url_for('login'))


@app.route('/dashboard')
@login_required
def dashboard():
    doc = current_doctor()

    # Personal stats
    my_cases = PatientCase.query.filter_by(doctor_id=doc.id).order_by(PatientCase.created_at.desc()).limit(5).all()
    my_counts_by_subtype = (
        db.session.query(PatientCase.cancer_subtype, func.count(PatientCase.id))
        .filter(PatientCase.doctor_id == doc.id)
        .group_by(PatientCase.cancer_subtype)
        .all()
    )

    # Global insights
    global_counts_by_subtype = (
        db.session.query(PatientCase.cancer_subtype, func.count(PatientCase.id))
        .group_by(PatientCase.cancer_subtype)
        .all()
    )

    # AI predicted outcomes (simple heuristic based on subtype + variants)
    ai_stats = compute_ai_outcomes_summary()

    return render_template(
        'dashboard.html',
        doctor=doc,
        my_cases=my_cases,
        my_counts_by_subtype=my_counts_by_subtype,
        global_counts_by_subtype=global_counts_by_subtype,
        ai_stats=ai_stats,
    )


@app.route('/add_case', methods=['GET', 'POST'])
@login_required
def add_case():
    doc = current_doctor()
    if request.method == 'POST':
        age_range = request.form.get('age_range')
        sex = request.form.get('sex')
        subtype = request.form.get('cancer_subtype')
        variants_raw = request.form.get('genomic_variants', '')
        variants = [v.strip() for v in variants_raw.split(',') if v.strip()]
        drug_name = request.form.get('drug_name')
        start_date = request.form.get('start_date')
        end_date = request.form.get('end_date')
        outcome = request.form.get('outcome')
        resistance = request.form.get('resistance') == 'on'
        notes = request.form.get('notes')

        treatments = [{
            'drug_name': drug_name,
            'start_date': start_date,
            'end_date': end_date,
            'outcome': outcome,
        }]

        new_case = PatientCase(
            id=str(uuid.uuid4()),
            doctor_id=doc.id,
            age_range=age_range,
            sex=sex,
            cancer_subtype=subtype,
            genomic_variants_json=json.dumps(variants),
            treatments_json=json.dumps(treatments),
            resistance_flags=resistance,
            notes=notes,
            admission_dates_json=json.dumps([start_date]),
            charts_json=json.dumps({}),
            region=doc.region,
            outcome_text=outcome,
        )
        db.session.add(new_case)
        db.session.commit()
        flash('New patient case added.')
        return redirect(url_for('dashboard'))

    return render_template(
        'add_case.html',
        age_ranges=AGE_RANGES,
        sexes=SEXES,
        subtypes=CANCER_SUBTYPES,
        drugs=DRUGS,
        outcomes=OUTCOMES,
    )


@app.route('/search')
@login_required
def search():
    query = request.args.get('q', '').strip()
    region = request.args.get('region', '').strip()
    subtype = request.args.get('subtype', '').strip()
    age_range = request.args.get('age_range', '').strip()

    q = PatientCase.query

    if query:
        # Search by marker or notes
        q = q.filter(
            (PatientCase.genomic_variants_json.like(f'%{query}%')) |
            (PatientCase.notes.like(f'%{query}%')) |
            (PatientCase.outcome_text.like(f'%{query}%'))
        )
    if region:
        q = q.filter(PatientCase.region == region)
    if subtype:
        q = q.filter(PatientCase.cancer_subtype == subtype)
    if age_range:
        q = q.filter(PatientCase.age_range == age_range)

    results = q.order_by(PatientCase.created_at.desc()).limit(50).all()

    return render_template(
        'search.html',
        results=results,
        regions=["All"] + REGIONS,
        subtypes=["All"] + CANCER_SUBTYPES,
        age_ranges=["All"] + AGE_RANGES,
        query=query,
        selected_region=region or "All",
        selected_subtype=subtype or "All",
        selected_age_range=age_range or "All",
    )


@app.route('/experts', methods=['GET', 'POST'])
@login_required
def experts():
    doc = current_doctor()

    if request.method == 'POST':
        to_doctor_id = int(request.form.get('to_doctor_id'))
        body = request.form.get('body', '').strip()
        if to_doctor_id and body:
            msg = Message(from_doctor_id=doc.id, to_doctor_id=to_doctor_id, body=body)
            db.session.add(msg)
            db.session.commit()
            flash('Message sent to expert.')
            return redirect(url_for('experts'))

    # Match experts by similar cases or same region
    experts_list = (
        db.session.query(Doctor)
        .filter(Doctor.id != doc.id)
        .order_by(Doctor.region == doc.region, Doctor.verified.desc())
        .limit(20)
        .all()
    )

    recent_msgs = (
        db.session.query(Message)
        .filter((Message.from_doctor_id == doc.id) | (Message.to_doctor_id == doc.id))
        .order_by(Message.created_at.desc())
        .limit(20)
        .all()
    )

    return render_template('experts.html', experts=experts_list, recent_msgs=recent_msgs, me=doc)


@app.route('/analytics')
@login_required
def analytics():
    # Global subtype distribution
    subtype_counts = (
        db.session.query(PatientCase.cancer_subtype, func.count(PatientCase.id))
        .group_by(PatientCase.cancer_subtype)
        .all()
    )

    # Region distribution
    region_counts = (
        db.session.query(PatientCase.region, func.count(PatientCase.id))
        .group_by(PatientCase.region)
        .all()
    )

    ai_stats = compute_ai_outcomes_summary()

    return render_template(
        'analytics.html',
        subtype_counts=subtype_counts,
        region_counts=region_counts,
        ai_stats=ai_stats,
        regions=REGIONS,
    )


@app.route('/notifications')
@login_required
def notifications():
    doc = current_doctor()
    notifs = Notification.query.filter_by(doctor_id=doc.id).order_by(Notification.created_at.desc()).all()
    return render_template('notifications.html', notifications=notifs)


@app.route('/notifications/read/<int:notif_id>', methods=['POST'])
@login_required
def mark_notification_read(notif_id: int):
    doc = current_doctor()
    notif = Notification.query.filter_by(id=notif_id, doctor_id=doc.id).first_or_404()
    notif.is_read = True
    db.session.commit()
    return redirect(url_for('notifications'))


@app.route('/profile', methods=['GET', 'POST'])
@login_required
def profile():
    doc = current_doctor()
    if request.method == 'POST':
        email = request.form.get('email', '').strip()
        sharing_pref = request.form.get('sharing_pref', 'summary_only')
        doc.email = email or doc.email
        db.session.commit()
        flash('Profile updated.')
        return redirect(url_for('profile'))

    return render_template('profile.html', doctor=doc)


# -------------- AI Heuristic --------------

def compute_ai_outcomes_summary() -> Dict[str, Any]:
    # Simple heuristic: Hodgkin's has higher response probability with ABVD/Brentuximab; Non-Hodgkin's varies by MYD88/EZH2 variants
    cases = PatientCase.query.all()
    if not cases:
        return {"response": 0.0, "stable": 0.0, "progression": 0.0}

    weights = {"response": 0.0, "stable": 0.0, "progression": 0.0}
    for c in cases:
        prob_response = 0.4
        prob_stable = 0.35
        prob_progression = 0.25

        if c.cancer_subtype == "Hodgkin's lymphoma":
            # ABVD/Brentuximab push response up
            for t in c.treatments:
                d = t.get('drug_name', '')
                if 'ABVD' in d or 'Brentuximab' in d or 'Pembrolizumab' in d:
                    prob_response += 0.2
                    prob_progression -= 0.15
        else:
            # Non-Hodgkin: MYD88 and EZH2 positive respond better to BTK inhibitors
            if any(v.startswith('MYD88') or v.startswith('EZH2') for v in c.genomic_variants):
                for t in c.treatments:
                    if 'Ibrutinib' in t.get('drug_name', '') or 'Acalabrutinib' in t.get('drug_name', ''):
                        prob_response += 0.15
                        prob_progression -= 0.1

        if c.resistance_flags:
            prob_progression += 0.1
            prob_response -= 0.05

        # Normalize
        s = prob_response + prob_stable + prob_progression
        prob_response /= s
        prob_stable /= s
        prob_progression /= s

        weights['response'] += prob_response
        weights['stable'] += prob_stable
        weights['progression'] += prob_progression

    n = len(cases)
    return {k: round(v / n, 3) for k, v in weights.items()}


# -------------- App init --------------
@app.before_first_request
def init_app():
    seed_initial_data()


if __name__ == '__main__':
    seed_initial_data()
    app.run(host='0.0.0.0', port=8000, debug=True)