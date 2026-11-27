import { ArrowUpRight } from "lucide-react";

export default function CategorySection({
  categories,
  onSelectCategory,
}) {
  return (
    <section className="section categories-section" id="categories">
      <div className="section-heading">
        <div>
          <span className="eyebrow">EXPLORE STELLAR</span>
          <h2>Shop by category</h2>
        </div>

        <p>Find exactly what you're looking for.</p>
      </div>

      <div className="category-grid">
        {categories.map((category) => (
          <button
            className="category-card"
            key={category.name}
            onClick={() => onSelectCategory(category.name)}
          >
            <img src={category.image} alt={category.name} />

            <div className="category-overlay">
              <div>
                <h3>{category.name}</h3>
                <p>{category.description}</p>
              </div>

              <span className="category-arrow">
                <ArrowUpRight size={20} />
              </span>
            </div>
          </button>
        ))}
      </div>
    </section>
  );
}
