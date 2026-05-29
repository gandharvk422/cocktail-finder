import express from "express";
import axios from "axios";
import { fileURLToPath } from "url";
import { dirname } from "path";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const app = express();
const port = 3000;
const API_URL = "https://www.thecocktaildb.com/api/json/v1/1";

app.set("view engine", "ejs");
app.set("views", __dirname + "/views");
app.use(express.static(__dirname + "/public"));
app.use(express.urlencoded({ extended: true }));

function extractIngredients(drink) {
    const ingredients = [];
    for (let i = 1; i <= 15; i++) {
        const name = drink[`strIngredient${i}`];
        const measure = drink[`strMeasure${i}`];
        if (name && name.trim()) {
            ingredients.push({
                name: name.trim(),
                measure: measure ? measure.trim() : "To taste",
            });
        }
    }
    
    return ingredients;
}

app.get("/", async (req, res) => {
    try {
        const response = await axios.get(`${API_URL}/random.php`);
        const drink = response.data.drinks[0];
        const featuredDrink = {
            id: drink.idDrink,
            name: drink.strDrink,
            category: drink.strCategory,
            glass: drink.strGlass,
            instructions: drink.strInstructions,
            image: drink.strDrinkThumb,
            alcoholic: drink.strAlcoholic,
            ingredients: extractIngredients(drink),
        };

        res.render("index", { featuredDrink, error: null });
    }
    catch (error) {
        console.error(error.message);
        res.render("index", { featuredDrink: null, error: "Could not load cocktail." });
    }
});

app.get("/search", async (req, res) => {
    const query = req.query.q?.trim();

    if (!query) {
        return res.render("search", { results: [], query: "", error: "Please enter a cocktail name." });
    }

    try {
        const response = await axios.get(`${API_URL}/search.php`, {
            params: { s: query },
        });

        const drinks = response.data.drinks;

        const results = drinks ? drinks.map(drink => ({
            id: drink.idDrink,
            name: drink.strDrink,
            category: drink.strCategory,
            alcoholic: drink.strAlcoholic,
            glass: drink.strGlass,
            image: drink.strDrinkThumb,
            ingredients: extractIngredients(drink),
        })) : [];

        res.render("search", { results, query, error: null });
    }
    catch (error) {
        console.error(error.message);
        res.render("search", { results: [], query, error: "Search failed. Try again." });
    }
});

app.get("/cocktail/:id", async (req, res) => {
    try {
        const response = await axios.get(`${API_URL}/lookup.php`, {
            params: { i: req.params.id },
        });

        const drink = response.data.drinks?.[0];

        if (!drink)
        {
            return res.render("error", { message: "Cocktail not found!" });
        }

        const cocktail = {
            id: drink.idDrink,
            name: drink.strDrink,
            category: drink.strCategory,
            alcoholic: drink.strAlcoholic,
            glass: drink.strGlass,
            instructions: drink.strInstructions,
            image: drink.strDrinkThumb,
            ingredients: extractIngredients(drink),
        };

        res.render("cocktail", { cocktail });
    }
    catch (error)
    {
        console.error(error.message);
        res.render("error", { message: "Could not load cocktail details." });
    }
});

app.get("/category", async (req, res) => {
    const category = req.query.c;

    if (!category) {
        try {
            const response = await axios.get(`${API_URL}/list.php?c=list`);
            const categories = response.data.drinks.map(d => d.strCategory);
            return res.render("category", { categories, results: [], selected: null, error: null });
        }
        catch (error) {
            return res.render("category", { categories: [], results: [], selected: null, error: "Could not load categories." });
        }
    }

    try {
        const [catResponse, listResponse] = await Promise.all([
            axios.get(`${API_URL}/filter.php`, { params: { c: category } }),
            axios.get(`${API_URL}/list.php?c=list`),
        ]);

        const results = catResponse.data.drinks ? catResponse.data.drinks.map(d => ({
            id: d.idDrink,
            name: d.strDrink,
            image: d.strDrinkThumb,
        }))
        : [];

        const categories = listResponse.data.drinks.map(d => d.strCategory);
        res.render("category", { categories, results, selected: category, error: null });
    }
    catch (error) {
        res.render("category", { categories: [], results: [], selected: category, error: "Could not load cocktails." });
    }
});

app.get("/random", async (req, res) => {
    try {
        const response = await axios.get(`${API_URL}/random.php`);
        const id = response.data.drinks[0].idDrink;
        res.redirect(`/cocktail/${id}`);
    }
    catch (error) {
        console.error(error.message);
        res.render("error", { message: "Could not fetch a random cocktail." });
    }
})

app.listen(port, () => {
    console.log(`🍹 Cocktail Finder running at http://localhost:${port}`);
});