"""Emit an ai-tutor curriculum pack (schema_version 1) from the Mihur
question-bank dump (dump.json), scoped to Ontario MTH1W (grade 9)."""
import json
import os

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
with open(os.path.join(ROOT, "docs/curriculum/sources/mihur-question-bank-dump.json")) as _f:
    DUMP = json.load(_f)

# QB fine-grained familyCode -> (app GENERATORS key, confidence note)
FAMILY_MAP = {
    "MATH.EARLY.TENFRAME.COUNT": ("COMPARE_NUMBERS", "weak: ten-frame counting"),
    "MATH.GEO.POLYGON.SIDES": ("CLASSIFY_SHAPE", "weak: polygon side counting"),
    "MATH.EARLY.ADD_SUB.FACTS": ("ADDITION_WITHIN_20", "weak: mixed add/sub"),
    "MATH.EARLY.CLOCK.READ": ("TIME_TO_HOUR_HALF_HOUR", "ok"),
    "MATH.EARLY.NUMBERLINE.ID": ("COMPARE_NUMBERS", "weak: number-line identification"),
    "MATH.NS.INT.OPS": ("INTEGER_OPERATIONS", "ok"),
    "MATH.NS.ORDER.OPS": ("ARITHMETIC", "ok"),
    "MATH.NUM.MULT.FLUENCY": ("MULTIPLICATION_WITHIN_100", "ok"),
    "MATH.NUM.DIV.FLUENCY": ("DIVISION_WITHIN_100", "ok"),
    "MATH.FRAC.BAR.ID": ("UNIT_FRACTION", "weak: bar identification"),
    "MATH.FRAC.ADD_SUB": ("FRACTION_OPERATIONS", "ok"),
    "MATH.FRAC.DEC_PCT": ("DECIMAL_OPERATIONS", "weak: conversions"),
    "MATH.NUM.EXPONENT.LAWS": ("SIMPLIFY_EXPRESSION", "weak: exponent laws"),
    "MATH.NUM.SCI_NOTATION": ("POWERS_OF_TEN", "ok"),
    "M8.ALG.DIST": ("SIMPLIFY_EXPRESSION", "ok"),
    "MATH.ALG.EXPR.ERROR.DISTRIBUTE": ("SIMPLIFY_EXPRESSION", "weak: error diagnosis"),
    "MATH.ALG.LIKE.COMBINE": ("COMBINE_LIKE_TERMS", "ok"),
    "MATH.ALG.EXPR.EVALUATE": ("SIMPLIFY_EXPRESSION", "weak: substitution eval"),
    "MATH.ALG.EQ.ONE.MULT": ("EQUATION_BALANCE", "ok"),
    "TWO_STEP_SIGNED_RATIONAL": ("SOLVE_EQUATION", "ok"),
    "MATH.ALG.EQ.MULTISTEP.DISTRIBUTE": ("SOLVE_EQUATION", "ok"),
    "MATH.ALG.EQ.MULTISTEP.BOTH_SIDES": ("SOLVE_EQUATION", "ok"),
    "MATH.ALG.BALANCE.SOLVE": ("EQUATION_BALANCE", "ok"),
    "MATH.ALG.QUAD.FACTOR_ROOT": ("QUADRATIC_FUNCTION", "weak: factoring"),
    "MATH.ALG.INEQ.LINEAR": ("LINEAR_INEQUALITIES", "ok"),
    "MATH.ALG.SYSTEM.PAIR": ("SYSTEM_OF_EQUATIONS", "ok"),
    "MATH.ALG.WORD.LINEAR_RATE": ("ALGEBRA_WORD_PROBLEM", "ok"),
    "MATH.ALG.POLY.DIV_MONOMIAL": ("POLYNOMIAL_ADD_SUBTRACT", "weak: division by monomial"),
    "MATH.ALG.LINEAR.FROM_GRAPH_TOV": ("LINEAR_GRAPH", "ok"),
    "MATH.ALG.CODING.PSEUDOCODE": ("ALGEBRA_WORD_PROBLEM", "weak: no coding family"),
    "MATH.FUNC.LINEAR.EVALUATE": ("LINEAR_FUNCTION", "ok"),
    "MATH.FUNC.LINEAR.SLOPE.TABLE": ("LINEAR_FUNCTION", "ok"),
    "MATH.FUNC.QUAD.VERTEX": ("QUADRATIC_FUNCTION", "ok"),
    "MATH.CALC.POWER_RULE": ("QUADRATIC_FUNCTION", "UNMAPPED: calculus, review before use"),
    "MATH.FUNC.QUAD.VERTEX_PAIR": ("QUADRATIC_FUNCTION", "ok"),
    "MATH.RP.PROPORTION.SOLVE": ("SOLVE_EQUATION", "weak: proportions as equations"),
    "MATH.RP.PERCENT.CHANGE": ("DECIMAL_OPERATIONS", "weak: percent change"),
    "MATH.RP.UNIT.CONVERT": ("MEASUREMENT_CONVERSION", "ok"),
    "MATH.GEO.RECT.PERIMETER": ("AREA_PERIMETER_RECTANGLE", "ok"),
    "MATH.GEO.RECT.AREA": ("RECTANGLE_AREA", "ok"),
    "MATH.GEO.TRIANGLE.AREA": ("GEOMETRY_MEASURE", "weak: triangle area"),
    "MATH.GEO.CIRCLE.CIRCUM_AREA": ("GEOMETRY_MEASURE", "ok"),
    "MATH.GEO.ANGLE.PAIR": ("ANGLE_MEASUREMENT", "weak: angle relationships"),
    "MATH.GEO.TRANSVERSAL": ("LINES_PARALLEL_PERPENDICULAR", "ok"),
    "MATH.GEO.PYTHAGOREAN": ("PYTHAGOREAN", "ok"),
    "MATH.GEO.PRISM.VOLUME": ("SOLID_VOLUME", "ok"),
    "MATH.GEO.COORD.DISTANCE": ("COORDINATE_PLANE", "ok"),
    "MATH.GEO.SIMILAR.TRIANGLES": ("SIMILARITY", "ok"),
    "MATH.GEO.TRIG.RATIO": ("GEOMETRY_2D", "weak: no trig family"),
    "MATH.GEO.EXTERIOR.ANGLE": ("GEOMETRY_2D", "ok"),
    "MATH.G.ANGLE.TRIANGLE": ("GEOMETRY_2D", "ok"),
    "MATH.GEO.NGON.ANGLE_SUM": ("GEOMETRY_2D", "ok"),
    "MATH.GEO.COORD.MIDPOINT": ("COORDINATE_PLANE", "ok"),
    "MATH.GEO.TRANSFORM.TRANSLATE": ("TRANSFORMATION", "ok"),
    "MATH.GEO.CIRCLE.INVERSE_RADIUS": ("GEOMETRY_MEASURE", "ok"),
    "MATH.GEO.COORD.MIDPOINT_PAIR": ("COORDINATE_PLANE", "ok"),
    "MATH.GEO.PYTHAG.RADICAL": ("RADICALS", "ok"),
    "MATH.GEO.SPECIAL.RIGHT": ("GEOMETRY_2D", "weak: special right triangles"),
    "MATH.GEO.COMPOSITE.2D": ("GEOMETRY_MEASURE", "weak: composite figures"),
    "MATH.GEO.CYLINDER_CONE": ("SOLID_VOLUME", "ok"),
    "MATH.GEO.COMPOSITE.3D": ("SOLID_VOLUME", "weak: composite solids"),
    "MATH.SP.CENTER.SUMMARY": ("CENTER_SPREAD", "ok"),
    "MATH.DATA.BARGRAPH.READ": ("BAR_GRAPH_READ", "ok"),
    "MATH.PROB.SIMPLE": ("PROBABILITY", "ok"),
    "MATH.DATA.BOXPLOT": ("STATISTICS", "ok"),
    # ---- skillsExtended.ts (42 K-12 additions) ----
    "MATH.EARLY.COUNT_OBJECTS": ("COMPARE_NUMBERS", "weak: object counting"),
    "MATH.EARLY.COMPARE_ORDER": ("COMPARE_NUMBERS", "ok"),
    "MATH.EARLY.NUMBER_BONDS": ("ADDITION_WITHIN_20", "weak: part-whole"),
    "MATH.EARLY.SHAPES_2D": ("CLASSIFY_SHAPE", "ok"),
    "MATH.EARLY.PLACE_VALUE_TENS": ("PLACE_VALUE_BASE_TEN", "ok"),
    "MATH.EARLY.MISSING_ADDEND": ("ADDITION_WITHIN_20", "weak: missing addend"),
    "MATH.EARLY.SKIP_COUNT": ("NUMBER_PATTERN", "weak: skip counting"),
    "MATH.EARLY.PICTOGRAPH": ("PICTURE_GRAPH_READ", "ok"),
    "MATH.EARLY.COINS": ("MONEY_COUNT", "ok"),
    "MATH.EARLY.HALVES_FOURTHS": ("FRACTION_HALVES_THIRDS_FOURTHS", "ok"),
    "MATH.NS.MULTIDIGIT_ADD_SUB": ("ADDITION_WITHIN_100", "weak: exceeds 100"),
    "MATH.NS.MULTIDIGIT_MULT_AREA": ("MULTI_DIGIT_MULTIPLICATION", "ok"),
    "MATH.NS.LONG_DIV_REMAINDER": ("LONG_DIVISION", "ok"),
    "MATH.NS.ROUNDING": ("ROUNDING", "ok"),
    "MATH.FRAC.EQUIV_COMPARE": ("FRACTION_EQUIVALENCE", "ok"),
    "MATH.FRAC.UNIT_MULT_WHOLE": ("MULTIPLY_FRACTION_BY_WHOLE", "ok"),
    "MATH.DEC.PLACE_ADD_SUB": ("DECIMAL_OPERATIONS", "ok"),
    "MATH.GEO.QUADRILATERALS": ("GEOMETRY_SHAPES", "ok"),
    "MATH.GEO.ANGLE_TYPES": ("ANGLE_MEASUREMENT", "weak: classification vs measuring"),
    "MATH.RP.MULTISTEP_WORD": ("WORD_PROBLEM", "ok"),
    "MATH.ALG.NUMBER_PATTERNS": ("NUMBER_PATTERN", "ok"),
    "MATH.DATA.LINE_PLOT_FRAC": ("LINE_PLOT_READ", "ok"),
    "MATH.NS.DIV_FRAC_SIGNED": ("DIVIDE_FRACTIONS", "ok"),
    "MATH.RP.UNIT_RATE_TABLE": ("PROPORTIONAL_GRAPH", "weak: unit rates"),
    "MATH.RP.PERCENT_PART_WHOLE": ("DECIMAL_OPERATIONS", "weak: percent part/whole"),
    "MATH.GEO.SURFACE_AREA_PRISM": ("SOLID_VOLUME", "weak: surface area vs volume"),
    "MATH.PROB.COMPOUND_TREE": ("PROBABILITY", "weak: compound events"),
    "MATH.DATA.SCATTER_LOBF": ("STATISTICS", "weak: scatterplot"),
    "MATH.FUNC.DOMAIN_RANGE": ("FUNCTIONS", "ok"),
    "MATH.FUNC.EXPONENTIAL": ("EXPONENTIAL_FUNCTION", "ok"),
    "MATH.FUNC.QUAD_FORMULA_NONMONIC": ("QUADRATIC_FUNCTION", "ok"),
    "MATH.FUNC.TRANSFORMATIONS": ("TRANSFORMATION", "weak: function transforms"),
    "MATH.FUNC.INVERSE": ("FUNCTIONS", "weak: inverse functions"),
    "MATH.TRIG.UNIT_CIRCLE": ("GEOMETRY_2D", "weak: no trig family"),
    "MATH.TRIG.SINE_COSINE_LAW": ("GEOMETRY_2D", "weak: no trig family"),
    "MATH.ALG.SEQ_SERIES": ("SEQUENCES", "ok"),
    "MATH.PROB.CONDITIONAL_COMB": ("PROBABILITY", "weak: conditional"),
    "MATH.DATA.NORMAL_SD": ("STATISTICS", "weak: normal distribution"),
    "MATH.CALC.LIMITS_INTRO": ("QUADRATIC_FUNCTION", "UNMAPPED: calculus, review before use"),
    "MATH.CALC.CHAIN_PRODUCT_RULE": ("QUADRATIC_FUNCTION", "UNMAPPED: calculus, review before use"),
    "MATH.CALC.INTEGRALS_INTRO": ("QUADRATIC_FUNCTION", "UNMAPPED: calculus, review before use"),
    "MATH.VEC.COMPONENTS_MAG": ("COORDINATE_PLANE", "weak: vectors"),
}

MODE_OUT = {"DIAGNOSTIC": "diagnostic", "GUIDED": "guided", "INDEPENDENT": "independent", "MASTERY": "mastery"}


# (skillCode, visual type) pairs whose prompts omit the data needed to answer.
# Everything else is skipped so serialization never leaks the answer or
# contradicts a self-contained prompt.
SERIALIZE_FOR = {
    ("G.4", "circle_diagram"),
    ("G.5", "angle_pair"),
    ("G.6", "transversal"),
    ("G.7", "right_triangle"),
    ("G.10", "similar_triangles"),
    ("G.12", "exterior_angle"),
    ("G.18", "right_triangle"),
    ("G.20", "composite_2d"),
    ("G.21", "cylinder_cone_3d"),
    ("B.16", "pseudocode"),
    ("E.4", "box_plot"),
    ("E.1", "triangle"),
}


def describe_visual(vtype: str, data: dict, prompt: str, latex: str | None) -> str | None:
    """Serialize visual-only problem data into a sentence, or None if the
    prompt is already self-contained."""
    if vtype == "right_triangle":
        legs = [f"leg a = {data['aLabel']}", f"leg b = {data['bLabel']}"]
        parts = legs + [f"hypotenuse c = {data['cLabel']}"]
        return "Right triangle with " + ", ".join(parts) + "."
    if vtype == "circle_diagram":
        measure = "diameter" if data.get("isDiameter") else "radius"
        return f"The circle has {measure} {data['value']} {data.get('unit', '')}.".strip()
    if vtype == "transversal":
        return f"The given angle measures {data['given']}°; the marked angle and the given angle are {data['relation']} angles."
    if vtype == "angle_pair":
        return f"The two angles are {data['kind']}; one angle measures {data['given']}°."
    if vtype == "exterior_angle":
        return f"The two remote interior angles measure {data['a']}° and {data['b']}°."
    if vtype == "triangle":
        return f"Two interior angles measure {data['a']}° and {data['b']}°."
    if vtype == "similar_triangles":
        return (
            f"In ΔABC two sides measure {data['a1']} and {data['b1']}; "
            f"the side in ΔDEF corresponding to the {data['a1']}-unit side measures {data['a2']}."
        )
    if vtype == "box_plot":
        s = data["series"][0]
        return (
            f"The box plot summarizes: minimum {s['min']}, Q1 {s['q1']}, "
            f"median {s['median']}, Q3 {s['q3']}, maximum {s['max']}."
        )
    if vtype == "composite_2d":
        if data.get("shape") == "l_shape":
            return (
                f"The L-shaped figure has overall width {data['w']} {data['unit']}, "
                f"overall height {data['h']} {data['unit']}, top segment width {data['topW']} {data['unit']}, "
                f"and right segment height {data['rightH']} {data['unit']}."
            )
        return None  # semicircle + other variants are self-describing in the prompt
    if vtype == "cylinder_cone_3d":
        return f"The {data['solid']} has radius {data['r']} {data['unit']} and height {data['h']} {data['unit']}."
    if vtype == "pseudocode":
        return "Program:\n" + "\n".join(data["lines"])
    if vtype == "area_model":
        return None  # promptLatex already carries the expression
    if vtype == "polygon_id":
        return None  # prompt states the side count
    if vtype in ("coordinate_grid", "bar_model"):
        return None  # prompts carry the coordinates/values already
    return None


def build_prompt(item: dict) -> str:
    prompt = item["prompt"].strip()
    latex = (item.get("promptLatex") or "").strip()
    if latex:
        prompt = f"{prompt} {latex}"
    vs = item.get("visualSpec")
    if vs:
        vtype = vs["type"]
        if (item.get("_skill_code"), vtype) in SERIALIZE_FOR:
            extra = describe_visual(vtype, vs.get("data", {}), prompt, latex or None)
            if extra:
                prompt = f"{prompt} {extra}".strip()
    table = item.get("table")
    if table:
        lines = [" | ".join(str(h) for h in table["headers"])]
        lines += [" | ".join(str(c) for c in row) for row in table["rows"]]
        prompt += "\n" + "\n".join(lines)
    choices = item.get("choices")
    if choices:
        prompt += "\n" + "   ".join(f"{c['id']}) {c['label']}" for c in choices)
    return prompt


# QB visual types that collide with ai-tutor renderer names but carry a
# different spec shape ({type, caption, data} vs the app's flat spec).
VISUAL_RENAME = {
    "right_triangle": "qb_right_triangle",
    "angle_pair": "qb_angle_pair",
    "area_model": "qb_area_model",
    "number_line": "qb_number_line",
    "balance_scale": "qb_balance_scale",
    "line_plot": "qb_line_plot",
}


def pack_visual(item: dict) -> dict | None:
    vs = item.get("visualSpec")
    if not vs:
        return None
    return {
        "type": VISUAL_RENAME.get(vs["type"], vs["type"]),
        **({"caption": vs["caption"]} if vs.get("caption") else {}),
        "data": vs.get("data", {}),
    }


GRADE_NUM = {"K": 0, **{str(i): i for i in range(1, 13)}}

JURISDICTIONS = {
    # qb_jurisdiction -> (jurisdiction block, authority block, curriculum code prefix)
    "ONTARIO": (
        {
            "country_code": "CA",
            "code": "ON",
            "name": "Ontario",
            "jurisdiction_type": "STATE_PROVINCE_TERRITORY",
            "source_uri": "https://www.dcp.edu.gov.on.ca/en/curriculum/secondary-mathematics",
        },
        {
            "code": "ON_MIN_ED",
            "name": "Ontario Ministry of Education",
            "authority_type": "STATE_AGENCY",
            "source_uri": "https://www.dcp.edu.gov.on.ca/en/curriculum/secondary-mathematics",
        },
        "ON_MIHUR_K12",
        "Ontario Mathematics — Mihur crosswalk (K–12)",
    ),
    "MARYLAND": (
        {
            "country_code": "US",
            "code": "MD",
            "name": "Maryland",
            "jurisdiction_type": "STATE_PROVINCE_TERRITORY",
            "source_uri": "https://marylandpublicschools.org",
        },
        {
            "code": "MSDE",
            "name": "Maryland State Department of Education",
            "authority_type": "STATE_AGENCY",
            "source_uri": "https://marylandpublicschools.org",
        },
        "MD_MIHUR_K12",
        "Maryland Mathematics — Mihur crosswalk (K–12)",
    ),
    "VIRGINIA": (
        {
            "country_code": "US",
            "code": "VA",
            "name": "Virginia",
            "jurisdiction_type": "STATE_PROVINCE_TERRITORY",
            "source_uri": "https://www.doe.virginia.gov",
        },
        {
            "code": "VDOE",
            "name": "Virginia Department of Education",
            "authority_type": "STATE_AGENCY",
            "source_uri": "https://www.doe.virginia.gov",
        },
        "VA_MIHUR_K12",
        "Virginia Mathematics — Mihur crosswalk (K–12)",
    ),
    "DC": (
        {
            "country_code": "US",
            "code": "DC",
            "name": "District of Columbia",
            "jurisdiction_type": "STATE_PROVINCE_TERRITORY",
            "source_uri": "https://osse.dc.gov",
        },
        {
            "code": "OSSE",
            "name": "DC Office of the State Superintendent of Education",
            "authority_type": "STATE_AGENCY",
            "source_uri": "https://osse.dc.gov",
        },
        "DC_MIHUR_K12",
        "District of Columbia Mathematics — Mihur crosswalk (K–12)",
    ),
    "TEXAS": (
        {
            "country_code": "US",
            "code": "TX",
            "name": "Texas",
            "jurisdiction_type": "STATE_PROVINCE_TERRITORY",
            "source_uri": "https://tea.texas.gov",
        },
        {
            "code": "TEA",
            "name": "Texas Education Agency",
            "authority_type": "STATE_AGENCY",
            "source_uri": "https://tea.texas.gov",
        },
        "TX_MIHUR_K12",
        "Texas Mathematics — Mihur crosswalk (K–12)",
    ),
    "CALIFORNIA": (
        {
            "country_code": "US",
            "code": "CA",
            "name": "California",
            "jurisdiction_type": "STATE_PROVINCE_TERRITORY",
            "source_uri": "https://www.cde.ca.gov",
        },
        {
            "code": "CDE",
            "name": "California Department of Education",
            "authority_type": "STATE_AGENCY",
            "source_uri": "https://www.cde.ca.gov",
        },
        "CA_MIHUR_K12",
        "California Mathematics — Mihur crosswalk (K–12)",
    ),
    "WASHINGTON": (
        {
            "country_code": "US",
            "code": "WA",
            "name": "Washington",
            "jurisdiction_type": "STATE_PROVINCE_TERRITORY",
            "source_uri": "https://ospi.k12.wa.us",
        },
        {
            "code": "OSPI",
            "name": "Washington Office of Superintendent of Public Instruction",
            "authority_type": "STATE_AGENCY",
            "source_uri": "https://ospi.k12.wa.us",
        },
        "WA_MIHUR_K12",
        "Washington Mathematics — Mihur crosswalk (K–12)",
    ),
    "NEW_YORK": (
        {
            "country_code": "US",
            "code": "NY",
            "name": "New York",
            "jurisdiction_type": "STATE_PROVINCE_TERRITORY",
            "source_uri": "https://www.nysed.gov",
        },
        {
            "code": "NYSED",
            "name": "New York State Education Department",
            "authority_type": "STATE_AGENCY",
            "source_uri": "https://www.nysed.gov",
        },
        "NY_MIHUR_K12",
        "New York Mathematics — Mihur crosswalk (K–12)",
    ),
}


def mihur_alias(qb_code: str) -> str:
    """Alias-namespace a QB canonicalSkillCode (``MATH.*``) so it can never
    auto-match an implemented canonical skill; manifest entries do the
    explicit mapping."""
    return "MATH.ELEMENTARY.MIHUR." + qb_code.removeprefix("MATH.")


def emit_manifest() -> None:
    """Upsert Mihur pack aliases into canonical_alias_map.v1.json.

    Each distinct QB canonicalSkillCode becomes one manifest alias. The QB
    codes that coincide with an implemented canonical skill code get a
    PROPOSED self-mapping; the rest are recorded UNMAPPED — the FAMILY_MAP
    generator mapping is a separate axis and does not certify canonical
    skill coverage (that review is #282 follow-up work).
    """
    from app.canonical_problem_families import FAMILIES

    known = {f.canonical_skill_code for f in FAMILIES.values()}
    groups: dict[str, list[str]] = {}
    for s in DUMP["skills"]:
        groups.setdefault(s["canonicalSkillCode"], []).append(s["code"])

    path = os.path.join(ROOT, "docs/curriculum/canonical_alias_map.v1.json")
    with open(path) as f:
        manifest = json.load(f)
    entries = {a["alias"]: a for a in manifest["aliases"]}
    for qb_code, skill_codes in groups.items():
        alias = mihur_alias(qb_code)
        evidence = [
            (
                f"Mihur QB canonical {qb_code} asserted by skills "
                f"{sorted(skill_codes)}; see "
                "scripts/ops/export_mihur_pack.py for provenance."
            )
        ]
        if qb_code in known:
            entries[alias] = {
                "alias": alias,
                "status": "PROPOSED",
                "relation": "ALL_OF",
                "target_skill_codes": [qb_code],
                "evidence": evidence,
                "reviewed_by": None,
            }
        else:
            entries[alias] = {
                "alias": alias,
                "status": "UNMAPPED",
                "relation": None,
                "target_skill_codes": [],
                "evidence": evidence,
                "reviewed_by": None,
            }
    manifest["aliases"] = [entries[k] for k in sorted(entries)]
    manifest["mapping_version"] = "draft-3-mihur"
    with open(path, "w") as f:
        json.dump(manifest, f, indent=2)
        f.write("\n")


def emit_pack(skills, qb_jur, jurisdiction, authority, cur_code, cur_name, version,
              grade_level, source_uri, prefix, outfile, weak_map) -> None:
    expectations: dict[str, dict] = {}
    out_skills = []
    for s in skills:
        qbf = s["familyCode"]
        app_family, note = FAMILY_MAP[qbf]
        if note != "ok":
            weak_map.add((s["code"], qbf, app_family, note))
        code = f"{prefix}.{s['code']}"
        std = s["jurisdictionStandards"][qb_jur]
        expectations.setdefault(std, {
            "source_identifier": std,
            "title": s["name"],
            "source_uri": source_uri,
            "strand": s["strand"],
            "description": s["shortDescription"],
        })
        problems = []
        seen_sigs = set()
        for i, item in enumerate(DUMP["problems"][s["code"]]):
            if "error" in item:
                continue
            # A question must exist in exactly one mode pool — the same
            # prompt+answer+figure served again at mastery isn't fresh
            # evidence.
            sig = json.dumps(
                {k: item.get(k) for k in
                 ("prompt", "promptLatex", "expectedAnswer", "visualSpec",
                  "table", "choices")},
                sort_keys=True)
            if sig in seen_sigs:
                continue
            seen_sigs.add(sig)
            item["_skill_code"] = s["code"]
            mode = MODE_OUT[item["mode"]]
            problem = {
                "key": f"{code.lower()}-{mode}-{i:02d}",
                "family": app_family,
                "prompt": build_prompt(item),
                "canonical_answer": str(item["expectedAnswer"]),
                "difficulty": int(item["difficulty"]),
                "objective": s["shortDescription"],
                "modes": [mode],
                "parameters": {
                    "seed": item["seed"],
                    "qb_skill": s["code"],
                    "qb_family": qbf,
                    "qb_contract": item["answerContract"],
                },
            }
            visual = pack_visual(item)
            if visual:
                problem["visual"] = visual
            problems.append(problem)
        max_grade = max(GRADE_NUM[g] for g in s["grades"])
        out_skills.append({
            "code": code,
            "name": s["name"],
            "description": s["shortDescription"],
            "difficulty_level": max(1, min(10, max_grade)),
            "canonical": {
                # Alias vocabulary, not an app canonical skill code — the
                # #282 contract requires pack aliases to resolve only via
                # the reviewed manifest (canonical_alias_map.v1.json).
                "code": mihur_alias(s["canonicalSkillCode"]),
                "name": s["name"],
                "description": s["shortDescription"],
            },
            "standard_refs": [std],
            "prerequisite_codes": [],
            "problem_families": [app_family],
            "problems": problems,
        })

    pack = {
        "schema_version": 1,
        "jurisdiction": jurisdiction,
        "authority": authority,
        "curriculum": {
            "code": cur_code,
            "name": cur_name,
            "version": version,
            "grade_level": grade_level,
            "source_uri": source_uri,
        },
        "expectations": sorted(expectations.values(), key=lambda e: e["source_identifier"]),
        "skills": out_skills,
        "readiness": {
            "minimum_curated_per_skill": 4,
            "required_modes": ["diagnostic", "guided", "independent", "mastery"],
        },
    }
    out = os.path.join(ROOT, "docs/curriculum/packs", outfile)
    with open(out, "w") as f:
        json.dump(pack, f, indent=1, ensure_ascii=False)
    n_problems = sum(len(s["problems"]) for s in out_skills)
    n_visual = sum(1 for s in out_skills for p in s["problems"] if "visual" in p)
    print(f"wrote {outfile}: {len(out_skills)} skills, {len(expectations)} "
          f"expectations, {n_problems} problems ({n_visual} with visuals)")


def main() -> None:
    weak_map: set = set()

    # Focused Ontario grade-9 pack (the original MTH1W crosswalk).
    emit_pack(
        [s for s in DUMP["skills"] if "9" in s["grades"]],
        "ONTARIO",
        JURISDICTIONS["ONTARIO"][0], JURISDICTIONS["ONTARIO"][1],
        "MTH1W_MIHUR",
        "Ontario Grade 9 Mathematics (MTH1W) — Mihur crosswalk",
        "2021", "9",
        "https://www.dcp.edu.gov.on.ca/en/curriculum/secondary-mathematics/courses/mth1w",
        "MTH1W.MIHUR", "ontario-mth1w-mihur-crosswalk.json", weak_map,
    )

    # One K–12 pack per jurisdiction — the Mihur crosswalk assigns every
    # skill to all jurisdictions, differentiated by standard refs.
    for qb_jur, (jurisdiction, authority, cur_code, cur_name) in JURISDICTIONS.items():
        emit_pack(
            DUMP["skills"],
            qb_jur,
            jurisdiction, authority, cur_code, cur_name,
            "2025", "K-12",
            jurisdiction["source_uri"],
            f"{jurisdiction['code']}.MIHUR",
            f"mihur-crosswalk-{jurisdiction['code'].lower()}-k12.json",
            weak_map,
        )

    emit_manifest()

    print("weak family mappings:")
    for w in sorted(weak_map):
        print("  ", w[0], w[1], "->", w[2], f"({w[3]})")


if __name__ == "__main__":
    main()
