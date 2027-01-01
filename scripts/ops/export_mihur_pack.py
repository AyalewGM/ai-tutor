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


def main() -> None:
    skills = [s for s in DUMP["skills"] if "9" in s["grades"]]
    expectations: dict[str, dict] = {}
    out_skills = []
    weak_map = []
    for s in skills:
        qbf = s["familyCode"]
        app_family, note = FAMILY_MAP[qbf]
        if note != "ok":
            weak_map.append((s["code"], qbf, app_family, note))
        code = f"MTH1W.MIHUR.{s['code']}"
        std = s["jurisdictionStandards"]["ONTARIO"]
        expectations.setdefault(std, {
            "source_identifier": std,
            "title": s["name"],
            "source_uri": "https://www.dcp.edu.gov.on.ca/en/curriculum/secondary-mathematics/courses/mth1w",
            "strand": s["strand"],
            "description": s["shortDescription"],
        })
        problems = []
        for i, item in enumerate(DUMP["problems"][s["code"]]):
            if "error" in item:
                continue
            item["_skill_code"] = s["code"]
            mode = MODE_OUT[item["mode"]]
            problems.append({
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
            })
        out_skills.append({
            "code": code,
            "name": s["name"],
            "description": s["shortDescription"],
            "difficulty_level": 9,
            "canonical": {
                "code": s["canonicalSkillCode"],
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
        "jurisdiction": {
            "country_code": "CA",
            "code": "ON",
            "name": "Ontario",
            "jurisdiction_type": "STATE_PROVINCE_TERRITORY",
            "source_uri": "https://www.dcp.edu.gov.on.ca/en/curriculum/secondary-mathematics",
        },
        "authority": {
            "code": "ON_MIN_ED",
            "name": "Ontario Ministry of Education",
            "authority_type": "STATE_AGENCY",
            "source_uri": "https://www.dcp.edu.gov.on.ca/en/curriculum/secondary-mathematics",
        },
        "curriculum": {
            "code": "MTH1W_MIHUR",
            "name": "Ontario Grade 9 Mathematics (MTH1W) — Mihur crosswalk",
            "version": "2021",
            "grade_level": "9",
            "source_uri": "https://www.dcp.edu.gov.on.ca/en/curriculum/secondary-mathematics/courses/mth1w",
        },
        "expectations": sorted(expectations.values(), key=lambda e: e["source_identifier"]),
        "skills": out_skills,
        "readiness": {
            "minimum_curated_per_skill": 4,
            "required_modes": ["diagnostic", "guided", "independent", "mastery"],
        },
    }
    out = os.path.join(ROOT, "docs/curriculum/packs/ontario-mth1w-mihur-crosswalk.json")
    with open(out, "w") as f:
        json.dump(pack, f, indent=1, ensure_ascii=False)
    n_problems = sum(len(s["problems"]) for s in out_skills)
    print(f"wrote {out}: {len(out_skills)} skills, {len(expectations)} expectations, {n_problems} problems")
    print("weak family mappings:")
    for w in weak_map:
        print("  ", w[0], w[1], "->", w[2], f"({w[3]})")


if __name__ == "__main__":
    main()
