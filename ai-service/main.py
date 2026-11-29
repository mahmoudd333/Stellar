import math
import re
from collections import Counter, defaultdict
from datetime import datetime, timezone
from typing import Literal

from fastapi import FastAPI
from pydantic import BaseModel, Field


app = FastAPI(
    title="Stellar AI Service",
    description="AI-powered recommendations and search for Stellar e-commerce",
    version="1.1.0",
)


class ProductInput(BaseModel):
    id: str
    name: str
    category: str
    description: str = ""
    price: float = 0
    rating: float = 0
    stock: int = 0
    tags: list[str] = Field(default_factory=list)
    colors: list[str] = Field(default_factory=list)
    seasons: list[str] = Field(default_factory=list)
    useCases: list[str] = Field(default_factory=list)

class InteractionInput(BaseModel):
    productId: str
    eventType: Literal["product_view", "add_to_cart", "purchase"]
    createdAt: datetime


class RecommendationRequest(BaseModel):
    products: list[ProductInput]
    interactions: list[InteractionInput] = Field(default_factory=list)
    limit: int = Field(default=8, ge=1, le=20)

class SemanticSearchRequest(BaseModel):
    query: str = Field(min_length=2, max_length=200)
    products: list[ProductInput]
    category: str | None = None
    limit: int = Field(default=24, ge=1, le=50)

STOP_WORDS = {
    "a", "an", "and", "are", "as", "at", "be", "by", "for",
    "from", "in", "is", "it", "of", "on", "or", "the", "to",
    "with", "your", "this", "that", "everyday", "designed",
}


EVENT_WEIGHTS = {
    "product_view": 1.0,
    "add_to_cart": 3.0,
    "purchase": 4.5,
}


def tokenize(text: str) -> list[str]:
    words = re.findall(r"[a-z0-9]+", text.lower())
    return [word for word in words if word not in STOP_WORDS and len(word) > 1]


def product_tokens(product: ProductInput) -> list[str]:
    content = " ".join([
        product.name,
        product.category,
        product.description,
        " ".join(product.tags),
    ])

    return tokenize(content)


def build_product_vectors(products: list[ProductInput]):
    documents = {
        product.id: Counter(product_tokens(product))
        for product in products
    }

    document_frequency = Counter()

    for words in documents.values():
        document_frequency.update(words.keys())

    total_documents = max(len(products), 1)
    vectors = {}

    for product_id, words in documents.items():
        vector = {}

        for word, frequency in words.items():
            term_frequency = 1 + math.log(frequency)
            inverse_frequency = math.log(
                (total_documents + 1) /
                (document_frequency[word] + 1)
            ) + 1

            vector[word] = term_frequency * inverse_frequency

        vectors[product_id] = vector

    return vectors


def normalize_vector(vector: dict[str, float]):
    magnitude = math.sqrt(sum(value * value for value in vector.values()))

    if magnitude == 0:
        return {}

    return {
        word: value / magnitude
        for word, value in vector.items()
    }


def cosine_similarity(first: dict[str, float], second: dict[str, float]):
    if not first or not second:
        return 0.0

    smaller, larger = (
        (first, second) if len(first) < len(second) else (second, first)
    )

    return sum(
        value * larger.get(word, 0.0)
        for word, value in smaller.items()
    )


def popular_recommendations(products: list[ProductInput], limit: int):
    available = [product for product in products if product.stock > 0]

    ranked = sorted(
        available,
        key=lambda product: (
            product.rating,
            product.stock,
        ),
        reverse=True,
    )

    return {
        "mode": "popular",
        "recommendations": [
            {
                "productId": product.id,
                "score": round(product.rating / 5, 4),
                "reason": "A popular pick to help you get started.",
            }
            for product in ranked[:limit]
        ],
    }


def rank_personalized(
    products: list[ProductInput],
    interactions: list[InteractionInput],
    limit: int,
):
    product_map = {product.id: product for product in products}

    valid_interactions = [
        event for event in interactions
        if event.productId in product_map
    ]

    if not valid_interactions:
        return popular_recommendations(products, limit)

    vectors = build_product_vectors(products)

    user_profile = defaultdict(float)
    category_preferences = defaultdict(float)
    interacted_ids = set()

    now = datetime.now(timezone.utc)

    for event in valid_interactions:
        product = product_map[event.productId]
        interacted_ids.add(event.productId)

        event_date = event.createdAt

        if event_date.tzinfo is None:
            event_date = event_date.replace(tzinfo=timezone.utc)

        age_days = max(
            0,
            (now - event_date.astimezone(timezone.utc)).total_seconds()
            / 86400,
        )

        recency_weight = math.exp(-age_days / 60)
        behavior_weight = EVENT_WEIGHTS[event.eventType]
        weight = behavior_weight * recency_weight

        category_preferences[product.category] += weight

        for word, value in vectors.get(event.productId, {}).items():
            user_profile[word] += value * weight

    normalized_profile = normalize_vector(user_profile)

    if not normalized_profile:
        return popular_recommendations(products, limit)

    max_category_preference = max(category_preferences.values(), default=1)

    candidates = [
        product for product in products
        if product.stock > 0 and product.id not in interacted_ids
    ]

    if not candidates:
        candidates = [
            product for product in products
            if product.stock > 0
        ]

    ranked = []

    for product in candidates:
        similarity = cosine_similarity(
            normalize_vector(vectors.get(product.id, {})),
            normalized_profile,
        )

        category_score = (
            category_preferences.get(product.category, 0)
            / max_category_preference
        )

        rating_score = max(0, min(product.rating, 5)) / 5

        final_score = (
            similarity * 0.72
            + category_score * 0.20
            + rating_score * 0.08
        )

        ranked.append({
            "productId": product.id,
            "score": round(final_score, 4),
            "reason": (
                f"Because you've shown interest in {product.category}."
            ),
        })

    ranked.sort(key=lambda item: item["score"], reverse=True)

    return {
        "mode": "personalized",
        "recommendations": ranked[:limit],
    }


@app.get("/health")
def health_check():
    return {
        "status": "success",
        "message": "Stellar AI service is running",
    }


@app.post("/recommendations/rank")
def get_recommendations(request: RecommendationRequest):
    result = rank_personalized(
        request.products,
        request.interactions,
        request.limit,
    )

    return {
        "success": True,
        **result,
    }

CATEGORY_ALIASES = {
    "fashion": ["clothing", "clothes", "apparel", "outfits"],
    "electronics": ["technology", "tech", "gadgets", "devices"],
    "home & living": [
        "home decor", "home goods", "household", "furniture"
    ],
    "beauty": ["skincare", "cosmetics", "makeup", "personal care"],
    "accessories": ["bags", "wallets", "fashion accessories"],
}

# Each group represents products that can reasonably substitute
# for one another in a specific product search.
PRODUCT_TYPE_GROUPS = {
    "footwear": [
        "sneakers", "sneaker", "shoes", "shoe",
        "trainers", "trainer", "footwear",
    ],
    "shirt": [
        "shirt", "shirts", "t shirt", "t-shirt",
        "tshirt", "polo", "top",
    ],
    "dress": ["dress", "dresses"],
    "shorts": ["shorts", "short"],
    "trousers": [
        "trousers", "pants", "jeans", "leggings",
    ],
    "jacket": ["jacket", "jackets", "coat", "coats"],
    "hoodie": ["hoodie", "hoodies", "sweatshirt"],
    "sweater": ["sweater", "sweaters", "jumper", "knitwear"],
    "headphones": ["headphones", "headphone", "headset"],
    "earbuds": ["earbuds", "earphones"],
    "phone": ["phone", "phones", "smartphone", "mobile"],
    "camera": ["camera", "cameras"],
    "watch": ["watch", "watches", "wristwatch"],
    "bag": ["bag", "bags", "handbag", "tote", "backpack"],
    "wallet": ["wallet", "wallets", "card holder"],
    "lamp": ["lamp", "lamps", "lighting"],
    "bottle": ["bottle", "bottles", "flask"],
    "skincare": [
        "skincare", "serum", "moisturizer",
        "cleanser", "sunscreen",
    ],
}

SEARCH_SYNONYMS = {
    "shirt": ["tshirt", "polo"],
    "tshirt": ["shirt", "polo"],
    "shoes": ["sneakers", "trainers"],
    "shoe": ["sneaker", "trainer"],
    "sneakers": ["shoes", "trainers"],
    "sneaker": ["shoe", "trainer"],
    "sofa": ["couch"],
    "couch": ["sofa"],
    "bag": ["backpack", "handbag", "tote"],
    "backpack": ["bag"],
    "earphones": ["earbuds"],
    "earbuds": ["earphones"],
    "phone": ["mobile", "smartphone"],
    "mobile": ["phone", "smartphone"],
    "jogging": ["running"],
    "workout": ["fitness", "exercise"],
    "warm": ["winter"],
    "lightweight": ["breathable"],
}

COLOR_WORDS = {
    "black", "white", "blue", "navy", "red", "green",
    "yellow", "pink", "purple", "brown", "beige",
    "gray", "grey", "orange",
}

SEASON_WORDS = {
    "spring", "summer", "autumn", "fall", "winter",
}

SEARCH_STOP_WORDS = {
    "a", "an", "and", "are", "for", "i", "in", "is",
    "it", "looking", "me", "of", "on", "please", "the",
    "to", "want", "with", "under", "below", "less",
    "than", "maximum", "max", "up", "within", "price",
    "budget", "cost", "that", "which", "suitable",
    "show", "find", "get", "some", "buy",
}


def normalize_search_text(value: str) -> str:
    return re.sub(r"[^a-z0-9]+", " ", value.lower()).strip()


def phrase_matches(phrase: str, text: str) -> bool:
    normalized_phrase = normalize_search_text(phrase)
    normalized_text = normalize_search_text(text)

    return bool(
        normalized_phrase
        and re.search(
            r"\b" + re.escape(normalized_phrase) + r"\b",
            normalized_text,
        )
    )


def detect_product_type(query: str):
    for group, aliases in PRODUCT_TYPE_GROUPS.items():
        if any(phrase_matches(alias, query) for alias in aliases):
            return {
                "group": group,
                "aliases": aliases,
            }

    return None


def extract_search_intent(query: str):
    normalized = query.lower()
    max_price = None

    price_match = re.search(
        r"(?:under|below|less than|maximum|max|up to|within|budget)"
        r"\s*(?:\$|usd)?\s*([\d,]+(?:\.\d+)?)",
        normalized,
    )

    if price_match:
        max_price = float(
            price_match.group(1).replace(",", "")
        )

    category = None

    for category_name, aliases in CATEGORY_ALIASES.items():
        candidates = [category_name, *aliases]

        if any(
            phrase_matches(candidate, normalized)
            for candidate in candidates
        ):
            category = category_name
            break

    colors = [
        color for color in COLOR_WORDS
        if phrase_matches(color, normalized)
    ]

    if "grey" in colors and "gray" not in colors:
        colors.append("gray")

    if "gray" in colors and "grey" not in colors:
        colors.append("grey")

    seasons = [
        season for season in SEASON_WORDS
        if phrase_matches(season, normalized)
    ]

    if "fall" in seasons and "autumn" not in seasons:
        seasons.append("autumn")

    if "autumn" in seasons and "fall" not in seasons:
        seasons.append("fall")

    product_type = detect_product_type(normalized)

    cleaned_query = re.sub(
        r"(?:under|below|less than|maximum|max|up to|within|budget)"
        r"\s*(?:\$|usd)?\s*[\d,]+(?:\.\d+)?",
        " ",
        normalized,
    )

    terms = [
        word for word in tokenize(cleaned_query)
        if word not in SEARCH_STOP_WORDS and not word.isdigit()
    ]

    return {
        "terms": terms,
        "category": category,
        "maxPrice": max_price,
        "colors": colors,
        "seasons": seasons,
        "productType": product_type,
    }


def expand_search_terms(terms: list[str]):
    expanded = set(terms)

    for term in terms:
        expanded.update(SEARCH_SYNONYMS.get(term, []))

    return expanded


def search_product_tokens(product: ProductInput):
    content = " ".join([
        product.name,
        product.category,
        product.description,
        " ".join(product.tags),
        " ".join(product.colors),
        " ".join(product.seasons),
        " ".join(product.useCases),
    ])

    return set(tokenize(content))


def product_matches_type(product: ProductInput, product_type):
    if not product_type:
        return True

    # Product type must be present in the name or tags.
    # A shared description word such as "running" is not enough.
    primary_content = " ".join([
        product.name,
        " ".join(product.tags),
    ])

    return any(
        phrase_matches(alias, primary_content)
        for alias in product_type["aliases"]
    )


def semantic_search(request: SemanticSearchRequest):
    intent = extract_search_intent(request.query)

    requested_category = (
        request.category
        if request.category and request.category.lower() != "all"
        else intent["category"]
    )

    expanded_terms = expand_search_terms(intent["terms"])

    searchable_products = [
        product for product in request.products
        if product.stock > 0
        and (
            not requested_category
            or product.category.lower() == requested_category.lower()
        )
        and (
            intent["maxPrice"] is None
            or product.price <= intent["maxPrice"]
        )
        and product_matches_type(
            product,
            intent["productType"],
        )
    ]

    if not searchable_products:
        return {
            "success": True,
            "mode": "semantic",
            "appliedFilters": {
                "category": requested_category,
                "maxPrice": intent["maxPrice"],
                "colors": intent["colors"],
                "seasons": intent["seasons"],
                "productType": (
                    intent["productType"]["group"]
                    if intent["productType"]
                    else None
                ),
            },
            "results": [],
        }

    product_vectors = build_product_vectors(searchable_products)

    query_vector = normalize_vector(
        Counter(expanded_terms)
    )

    ranked = []

    for product in searchable_products:
        product_tokens_set = search_product_tokens(product)

        exact_matches = set(intent["terms"]) & product_tokens_set
        expanded_matches = expanded_terms & product_tokens_set

        color_matches = (
            set(intent["colors"])
            & {color.lower() for color in product.colors}
        )

        season_matches = (
            set(intent["seasons"])
            & {season.lower() for season in product.seasons}
        )

        # If metadata exists for a requested attribute, enforce it.
        # Missing metadata is treated as unknown, not as a match.
        if intent["colors"] and product.colors and not color_matches:
            continue

        if intent["seasons"] and product.seasons and not season_matches:
            continue

        has_filters_only = (
            not intent["terms"]
            and (
                intent["maxPrice"] is not None
                or requested_category
                or intent["colors"]
                or intent["seasons"]
            )
        )

        if not expanded_matches and not has_filters_only:
            continue

        similarity = cosine_similarity(
            normalize_vector(product_vectors.get(product.id, {})),
            query_vector,
        )

        exact_score = (
            len(exact_matches) / max(len(intent["terms"]), 1)
        )

        expanded_score = (
            len(expanded_matches) / max(len(expanded_terms), 1)
        )

        # Product type is a strong signal for specific searches.
        type_score = 0.30 if intent["productType"] else 0

        facet_score = 0

        if color_matches:
            facet_score += 0.15

        if season_matches:
            facet_score += 0.15

        if requested_category:
            facet_score += 0.05

        rating_score = max(0, min(product.rating, 5)) / 5

        final_score = (
            similarity * 0.30
            + exact_score * 0.30
            + expanded_score * 0.10
            + type_score
            + facet_score
            + rating_score * 0.05
        )

        # Exclude weak matches instead of filling the result list
        # with unrelated products.
        minimum_score = (
            0.25 if intent["productType"] else 0.12
        )

        if final_score < minimum_score:
            continue

        reasons = []

        if intent["productType"]:
            reasons.append("Matches the requested product type")

        if color_matches:
            reasons.append("Matches the requested color")

        if season_matches:
            reasons.append("Matches the requested season")

        if not reasons:
            reasons.append("Relevant to your search")

        ranked.append({
            "productId": product.id,
            "score": round(final_score, 4),
            "reason": ". ".join(reasons) + ".",
        })

    ranked.sort(
        key=lambda item: item["score"],
        reverse=True,
    )

    return {
        "success": True,
        "mode": "semantic",
        "appliedFilters": {
            "category": requested_category,
            "maxPrice": intent["maxPrice"],
            "colors": intent["colors"],
            "seasons": intent["seasons"],
            "productType": (
                intent["productType"]["group"]
                if intent["productType"]
                else None
            ),
        },
        "results": ranked[:request.limit],
    }


@app.post("/search/semantic")
def semantic_search_endpoint(request: SemanticSearchRequest):
    return semantic_search(request)
