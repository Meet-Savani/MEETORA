import React from 'react'
import '../../styles/Categories.scss';
import { categories } from '../../data';
import { Link } from 'react-router-dom';

const Categories = () => {
    return (
        <div className='categories'>
            <h1>Explore Top categories</h1>
            <p>Explore our wide range of vacation rentals that cater to all types of travelers. Immerse yourself in the local culture, enjoy the comforts of home, and create unforgettable memories in your dream destination.</p>

            <div className="categories_list">
                {categories?.slice(1, 8).map((category, index) => (
                    <Link to={`/properties/category/${category.label}`} key={index}>
                        <div className="category">
                            <img
                                src={category.img?.startsWith('/') ? category.img : `/${category.img}`}
                                alt={category.label}
                                loading="lazy"
                                decoding="async"
                            />
                            <div className="overlay"></div>
                            <div className="category_text">
                                <div className="category_text_icon">
                                    {category.icon}
                                </div>
                                <p>{category.label}</p>
                            </div>
                        </div>
                    </Link>
                ))}
            </div>
        </div>
    )
}

export default Categories