/* CPM Core Connections Integrated II, chapter by chapter.
   Chapter and lesson numbers: CPM homework help (checked by tests/cpm.mts against tests/fixtures/cpm-lessons.json).
   Chapter titles and lesson titles from chapter 2 on: Mathleaks' table of contents for the 2015 edition.
   Chapter 1 lesson titles: the family's own printed copy of the book, which corrects two Mathleaks entries
   (1.2.2 adds "Tile", and 1.3.4 is "Angles and Sides of a Triangle", not a repeat of 1.3.3).
   Mathleaks repeats the previous lesson's title for 3.2.4, 4.1.2, 6.2.5 and 9.1.2, the same slip it makes at
   1.3.4, so those four titles are left null rather than guessed.
   Topics are our own one-line summaries; nothing is copied from the book. */
import { ACADEMY } from '../core/content.ts';

ACADEMY.cpmBook({
  id: 'int2',
  title: 'Core Connections Integrated II',
  short: 'Integrated II',
  band: 'High school',
  grade: 10,
  icon: 'INT2',
  hue: 330,
  homework: 'https://homework.cpm.org/category/CCI_CT/textbook/int2',
  sources: [
    'https://mathleaks.com/study/core-connections-integrated-ii-2015',
    'https://mathleaks.com/study/core-connections-integrated-ii-2015/2-section-2-1',
    'https://mathleaks.com/study/core-connections-integrated-ii-2015/1-section-1-3/53-99',
    'https://homework.cpm.org/category/CCI_CT/textbook/int2',
  ],
  chapters: [
    {
      n: 1,
      title: 'Exploring Algebraic and Geometric Relationships',
      lessons: [
        {
          id: '1.1.1',
          title: 'Attributes of Polygons',
          topic:
            'Sorting shapes by their attributes, such as equal sides, right angles and parallel sides, using Venn diagrams.',
          skills: ['g5.classify-shapes'],
        },
        {
          id: '1.1.2',
          title: 'More Attributes of Polygons',
          topic:
            'Describing polygons precisely by their sides, angles and symmetry, and seeing how the special quadrilaterals are related.',
          skills: ['g5.classify-shapes'],
        },
        {
          id: '1.2.1',
          title: 'Making Predictions and Investigating Results',
          topic:
            'Making a prediction, testing it, and using logical reasoning to explain why the result turned out the way it did.',
          skills: ['int2.counterexamples'],
        },
        {
          id: '1.2.2',
          title: 'Perimeters and Areas of Enlarging Tile Patterns',
          topic:
            'Making larger and larger copies of a tile shape and comparing how fast the perimeter and the area grow.',
          skills: ['geo.preserved-measures', 'math7.scale-drawings'],
        },
        {
          id: '1.2.3',
          title: 'Area as a Product and a Sum',
          topic:
            'Writing the area of an algebra-tile rectangle two ways: as length times width, and as the sum of its pieces.',
          skills: ['alg1.multiply-binomials', 'alg1.distribute', 'alg1.combine-like-terms'],
        },
        {
          id: '1.2.4',
          title: 'Describing a Graph',
          topic:
            'Giving a complete description of a graph: its shape, intercepts, domain and range, symmetry, and where it rises or falls.',
          skills: ['alg1.domain-range', 'int2.parabola-features', 'int1.domain-range'],
        },
        {
          id: '1.3.1',
          title: 'Angle Pair Relationships',
          topic:
            'Using vertical angles, linear pairs, and complementary and supplementary angles to find missing angle measures.',
          skills: ['math7.angle-pairs', 'geo.angle-relationships'],
        },
        {
          id: '1.3.2',
          title: 'Angles Formed by Transversals',
          topic:
            'Naming the angle pairs a transversal makes with two parallel lines, such as corresponding and alternate interior angles.',
          skills: ['geo.angle-relationships'],
        },
        {
          id: '1.3.3',
          title: 'More Angles Formed by Transversals',
          topic:
            'Using parallel-line angle relationships, including same-side interior angles, to write and solve equations for angles.',
          skills: ['geo.angle-relationships', 'math7.angle-pairs'],
        },
        {
          id: '1.3.4',
          title: 'Angles and Sides of a Triangle',
          topic:
            'Why the angles of a triangle always add to 180°, and how that fact and exterior angles help find missing angles.',
          skills: ['math8.triangle-angles', 'geo.angle-relationships'],
        },
      ],
    },
    {
      n: 2,
      title: 'Justification and Similarity',
      lessons: [
        {
          id: '2.1.1',
          title: 'Triangle Congruence Theorems',
          topic:
            'Deciding whether two triangles must be congruent using SSS, SAS, ASA, AAS and HL, and why SSA and AAA are not enough.',
          skills: ['geo.congruence-criteria', 'int1.congruence-criteria'],
        },
        {
          id: '2.1.2',
          title: 'Flowcharts for Congruence',
          topic:
            'Organizing the facts that prove two triangles congruent in a flowchart, with a reason for every step.',
          skills: ['int2.proof-reasons', 'geo.congruence-criteria', 'int1.congruence-criteria'],
        },
        {
          id: '2.1.3',
          title: 'Converses',
          topic: 'Writing the converse of a conditional statement and deciding whether the converse is also true.',
          skills: ['int2.converses'],
        },
        {
          id: '2.1.4',
          title: 'Proof by Contradiction',
          topic:
            'Proving a statement by assuming the opposite and showing that the assumption leads to something impossible.',
          skills: ['int2.proof-by-contradiction'],
        },
        {
          id: '2.2.1',
          title: 'Dilations',
          topic:
            'Enlarging and shrinking figures from a center point by a scale factor, and noticing what changes and what stays the same.',
          skills: ['geo.dilations', 'geo.preserved-measures'],
        },
        {
          id: '2.2.2',
          title: 'Similarity',
          topic:
            'Similar figures have the same shape: matching angles are equal and matching sides share one ratio, the scale factor.',
          skills: ['int2.similar-triangles', 'geo.similar-triangles', 'math7.scale-drawings'],
        },
        {
          id: '2.3.1',
          title: 'Conditions for Triangle Similarity',
          topic:
            'Finding the shortcuts, such as AA and SSS similarity, that are enough to show two triangles are similar.',
          skills: ['geo.similar-triangles', 'int2.similar-triangles'],
        },
        {
          id: '2.3.2',
          title: 'Determining Similar Triangles',
          topic:
            'Deciding whether two triangles are similar, naming the condition, and writing the similarity statement in matching order.',
          skills: ['geo.similar-triangles', 'int2.similar-triangles'],
        },
        {
          id: '2.3.3',
          title: 'Applying Similarity',
          topic:
            'Using similar triangles to find unknown lengths, including heights and distances too large to measure directly.',
          skills: ['int2.similar-triangles', 'geo.triangle-proportionality', 'geo.similar-triangles'],
        },
        {
          id: '2.3.4',
          title: 'Similar Triangle Proofs',
          topic:
            'Writing flowchart proofs that two triangles are similar, then using the similarity to reach further conclusions.',
          skills: ['int2.proof-reasons', 'geo.similar-triangles'],
        },
      ],
    },
    {
      n: 3,
      title: 'Probability and Trigonometry',
      lessons: [
        {
          id: '3.1.1',
          title: 'Using an Area Model',
          topic:
            'Drawing an area model, a rectangle split by probabilities, to find the chance that two events happen together.',
          skills: ['int2.compound-probability', 'math7.compound-probability'],
        },
        {
          id: '3.1.2',
          title: 'Using a Tree Diagram',
          topic: 'Using tree diagrams to list outcomes and find probabilities for chance events that happen in stages.',
          skills: ['math7.compound-probability', 'int2.compound-probability'],
        },
        {
          id: '3.1.3',
          title: 'Probability Models',
          topic:
            'Building a probability model for a chance situation and checking it against the results of a simulation.',
          skills: ['math7.simple-probability', 'int2.compound-probability'],
        },
        {
          id: '3.1.4',
          title: 'Unions, Intersections, and Complements',
          topic: 'Finding probabilities of "or", "and" and "not" events with Venn diagrams and the addition rule.',
          skills: ['int2.compound-probability', 'pre.compound-probability'],
        },
        {
          id: '3.1.5',
          title: 'Expected Value',
          topic: 'Calculating expected value to predict the long-run average result of a game or other chance process.',
          skills: ['int2.expected-value'],
        },
        {
          id: '3.2.1',
          title: 'Constant Ratios in Right Triangles',
          topic:
            'Seeing that similar slope triangles share the same rise-to-run ratio, so each angle has its own slope ratio.',
          skills: ['int2.similar-triangles', 'math8.slope'],
        },
        {
          id: '3.2.2',
          title: 'Connecting Slope Ratios to Specific Angles',
          topic:
            'Matching slope ratios to specific angles and starting a table of those ratios to find missing side lengths.',
          skills: ['int2.tangent-ratio', 'int2.trig-ratios'],
        },
        {
          id: '3.2.3',
          title: 'Expanding the Trig Table',
          topic:
            'Adding more angles to the table of slope ratios and using it to find missing sides of right triangles.',
          skills: ['int2.tangent-ratio', 'int2.trig-ratios', 'int2.solve-right-triangles'],
        },
        {
          id: '3.2.4',
          title: null,
          topic:
            "Calling the slope ratio the tangent and using the calculator's tangent key to find missing side lengths.",
          skills: ['int2.tangent-ratio', 'int2.tangent-applications', 'int2.solve-right-triangles'],
        },
        {
          id: '3.2.5',
          title: 'Applying the Tangent Ratio',
          topic: 'Using the tangent ratio to solve real-world problems, such as finding heights and distances.',
          skills: ['int2.tangent-applications', 'int2.solve-right-triangles', 'geo.solve-right-triangles'],
        },
      ],
    },
    {
      n: 4,
      title: 'Factoring and More Trigonometry',
      lessons: [
        {
          id: '4.1.1',
          title: 'Introduction to Factoring Expressions',
          topic:
            'Factoring as the reverse of multiplying: arranging algebra tiles into a rectangle and writing its area as a product.',
          skills: ['int2.factor-trinomials-a1', 'int2.gcf-factoring'],
        },
        {
          id: '4.1.2',
          title: null,
          topic:
            'Factoring quadratic expressions without tiles, using a generic rectangle and a diamond problem to find the terms.',
          skills: ['int2.factor-trinomials-a1', 'int2.factor-trinomials-a'],
        },
        {
          id: '4.1.3',
          title: 'Factoring More Quadratics',
          topic:
            'Factoring quadratics whose leading coefficient is not 1, and recognizing ones that cannot be factored.',
          skills: ['int2.factor-trinomials-a', 'int2.factor-trinomials-a1'],
        },
        {
          id: '4.1.4',
          title: 'Factoring Completely',
          topic:
            'Factoring an expression completely: take out the greatest common factor first, then factor what is left.',
          skills: ['int2.gcf-factoring', 'int3.poly-factor', 'int2.factor-trinomials-a'],
        },
        {
          id: '4.1.5',
          title: 'Factoring Special Cases',
          topic:
            'Recognizing and factoring special patterns: the difference of two squares and perfect square trinomials.',
          skills: ['int2.difference-of-squares', 'int2.factor-trinomials-a1'],
        },
        {
          id: '4.2.1',
          title: 'Sine and Cosine Ratios',
          topic: 'Two new trig ratios, sine and cosine, which compare a leg of a right triangle with its hypotenuse.',
          skills: ['int2.trig-ratios', 'geo.trig-ratios', 'int2.solve-right-triangles'],
        },
        {
          id: '4.2.2',
          title: 'Selecting a Trig Tool',
          topic:
            'Choosing sine, cosine or tangent to match the angle and sides you know, then solving for the missing side.',
          skills: ['int2.solve-right-triangles', 'int2.trig-ratios', 'geo.solve-right-triangles'],
        },
        {
          id: '4.2.3',
          title: 'Inverse Trigonometry',
          topic: 'Using inverse sine, cosine and tangent to find an angle of a right triangle from two of its sides.',
          skills: ['int2.solve-right-triangles', 'geo.solve-right-triangles'],
        },
        {
          id: '4.2.4',
          title: 'Trigonometric Applications',
          topic:
            'Applying trig ratios and inverse trig to real situations, such as angles of elevation and depression.',
          skills: ['int2.solve-right-triangles', 'geo.solve-right-triangles'],
        },
      ],
    },
    {
      n: 5,
      title: 'Quadratic Functions',
      lessons: [
        {
          id: '5.1.1',
          title: 'Investigating the Graphs of Quadratic Functions',
          topic:
            'Graphing quadratic functions and investigating the parabola: its vertex, intercepts and line of symmetry.',
          skills: ['int2.parabola-features', 'int2.transformations'],
        },
        {
          id: '5.1.2',
          title: 'Multiple Representations of Quadratic Functions',
          topic:
            'Connecting the equation, table, graph and situation of a quadratic, and seeing where each feature shows up.',
          skills: ['int2.parabola-features', 'int2.quadratic-models'],
        },
        {
          id: '5.1.3',
          title: 'Zero Product Property',
          topic:
            'If a product is zero, one factor must be zero: using this to solve factored quadratics and find x-intercepts.',
          skills: ['int2.solve-by-factoring', 'alg1.solve-quadratics'],
        },
        {
          id: '5.1.4',
          title: 'Writing Equations for Quadratic Functions',
          topic:
            "Working backwards from a parabola's graph, such as its x-intercepts and one more point, to write its equation.",
          skills: ['int2.write-quadratic', 'int2.parabola-features'],
        },
        {
          id: '5.1.5',
          title: 'Completing the Quadratic Web',
          topic: 'Moving between all four representations of a quadratic: situation, table, graph and equation.',
          skills: [
            'int2.parabola-features',
            'int2.write-quadratic',
            'int2.quadratic-models',
            'int2.solve-by-factoring',
          ],
        },
        {
          id: '5.2.1',
          title: 'Perfect Square Equations',
          topic: 'Solving quadratic equations such as (x − 3)² = 25 by taking the square root of both sides.',
          skills: ['int2.solve-square-roots'],
        },
        {
          id: '5.2.2',
          title: 'Completing the Square',
          topic: 'Completing the square, with algebra tiles, to rewrite a quadratic in graphing (vertex) form.',
          skills: ['int2.complete-the-square'],
        },
        {
          id: '5.2.3',
          title: 'More Completing the Square',
          topic: 'Completing the square to find the vertex of a parabola and to solve quadratic equations.',
          skills: ['int2.complete-the-square', 'int2.parabola-features'],
        },
        {
          id: '5.2.4',
          title: 'Introduction to the Quadratic Formula',
          topic: 'Solving any quadratic equation in standard form with the quadratic formula.',
          skills: ['int2.quadratic-formula', 'alg1.solve-quadratics'],
        },
        {
          id: '5.2.5',
          title: 'Solving and Applying Quadratic Equations',
          topic:
            'Choosing a method (factoring, square roots or the formula) to solve a quadratic equation, and using it in context.',
          skills: [
            'int2.quadratic-models',
            'int2.quadratic-formula',
            'int2.solve-by-factoring',
            'int2.solve-square-roots',
          ],
        },
        {
          id: '5.2.6',
          title: 'Introducing Complex Numbers',
          topic:
            'Meeting the imaginary unit i, so quadratics with no real solutions have complex ones, and computing with them.',
          skills: ['int2.imaginary-numbers', 'int2.complex-arithmetic', 'int2.quadratic-formula'],
        },
      ],
    },
    {
      n: 6,
      title: 'More Right Triangles',
      lessons: [
        {
          id: '6.1.1',
          title: 'Special Right Triangles',
          topic:
            'The side-length patterns of 45°-45°-90° and 30°-60°-90° triangles, and using them to find missing sides.',
          skills: ['int2.special-right-triangles', 'geo.pythagorean-special'],
        },
        {
          id: '6.1.2',
          title: 'Pythagorean Triples',
          topic:
            'Whole-number side lengths that fit the Pythagorean theorem, such as 3-4-5 and 5-12-13, and their multiples.',
          skills: ['int2.pythagorean-theorem', 'math8.pythagorean-theorem'],
        },
        {
          id: '6.1.3',
          title: 'Special Right Triangles and Trigonometry',
          topic: 'Using special right triangles to find exact values of sine, cosine and tangent for 30°, 45° and 60°.',
          skills: ['int2.special-right-triangles', 'int2.trig-ratios'],
        },
        {
          id: '6.1.4',
          title: 'Radicals and Fractional Exponents',
          topic: 'Simplifying square roots, and rewriting radicals as fractional exponents and back again.',
          skills: ['int2.rational-exponents', 'int2.radicals', 'alg1.simplify-roots'],
        },
        {
          id: '6.2.1',
          title: 'At Your Service',
          topic:
            "An application lesson that puts the chapter's right-triangle tools to work on a real-world modeling problem.",
          skills: ['int2.solve-right-triangles', 'int2.pythagorean-theorem'],
        },
        {
          id: '6.2.2',
          title: 'Angles on a Pool Table',
          topic:
            'Using reflections, where a ball bounces off a cushion at the same angle it hits, to aim shots on a pool table.',
          skills: ['geo.reflections', 'int2.similar-triangles'],
        },
        {
          id: '6.2.3',
          title: 'Shortest Distance Problems',
          topic:
            'Finding the shortest path that touches a line by reflecting a point across it, then measuring the straight-line distance.',
          skills: ['geo.reflections', 'int2.pythagorean-theorem', 'geo.distance-midpoint'],
        },
        {
          id: '6.2.4',
          title: 'The Number System and Deriving the Quadratic Formula',
          topic:
            'How rational, irrational and complex numbers fit together, and where the quadratic formula comes from.',
          skills: ['alg1.rational-irrational', 'int2.quadratic-formula', 'int2.imaginary-numbers'],
        },
        {
          id: '6.2.5',
          title: null,
          topic:
            'Completing the square on a general quadratic to derive the quadratic formula, and checking what kinds of numbers it gives.',
          skills: ['int2.quadratic-formula', 'int2.complete-the-square'],
        },
        {
          id: '6.2.6',
          title: 'Analyzing a Game',
          topic: 'Using probability and expected value to analyze a game of chance and decide whether it is fair.',
          skills: ['int2.expected-value', 'int2.compound-probability'],
        },
      ],
    },
    {
      n: 7,
      title: 'Proof and Conditional Probability',
      lessons: [
        {
          id: '7.1.1',
          title: 'Explore–Conjecture–Prove',
          topic:
            'Investigating a shape, making a conjecture about it, and then proving the conjecture with congruent triangles.',
          skills: ['int2.proof-reasons', 'int2.counterexamples', 'geo.congruence-criteria'],
        },
        {
          id: '7.1.2',
          title: 'Properties of Rhombi',
          topic:
            'Proving facts about rhombuses, such as their diagonals being perpendicular bisectors, using congruent triangles.',
          skills: ['int2.quadrilateral-properties', 'int2.proof-reasons', 'geo.congruence-criteria'],
        },
        {
          id: '7.1.3',
          title: 'Two-Column Proofs',
          topic: 'Writing proofs in two columns, with each statement on the left and the reason for it on the right.',
          skills: ['int2.proof-reasons', 'geo.congruence-criteria', 'geo.angle-relationships'],
        },
        {
          id: '7.1.4',
          title: 'More Geometric Proofs',
          topic: 'Practicing proofs about triangles and quadrilaterals in both flowchart and two-column form.',
          skills: ['int2.proof-reasons', 'int2.quadrilateral-properties', 'geo.congruence-criteria'],
        },
        {
          id: '7.1.5',
          title: 'Using Similar Triangles to Prove Theorems',
          topic:
            'Using similar triangles to prove theorems, such as the triangle proportionality theorem and the Pythagorean theorem.',
          skills: ['geo.triangle-proportionality', 'geo.similar-triangles'],
        },
        {
          id: '7.2.1',
          title: 'Conditional Probability and Independence',
          topic:
            'Finding the probability of one event given that another has happened, and testing whether two events are independent.',
          skills: ['int2.conditional-probability', 'int2.compound-probability'],
        },
        {
          id: '7.2.2',
          title: 'More Conditional Probability',
          topic: 'Using two-way tables and tree diagrams to calculate conditional probabilities.',
          skills: ['int2.conditional-probability', 'math8.two-way-tables'],
        },
        {
          id: '7.2.3',
          title: 'Applications of Probability',
          topic:
            'Applying conditional probability, independence and expected value to real-world questions and decisions.',
          skills: ['int2.conditional-probability', 'int2.compound-probability', 'int2.expected-value'],
        },
      ],
    },
    {
      n: 8,
      title: 'Polygons and Circles',
      lessons: [
        {
          id: '8.1.1',
          title: 'Constructing Triangle Centers',
          topic:
            'Constructing the centers of a triangle, where its angle bisectors, perpendicular bisectors or medians meet.',
          skills: ['int2.triangle-centers'],
        },
        {
          id: '8.2.1',
          title: 'Angles of Polygons',
          topic:
            'Finding the sum of the interior angles of any polygon, and the size of each angle of a regular polygon.',
          skills: ['geo.angle-relationships'],
        },
        {
          id: '8.2.2',
          title: 'Areas of Regular Polygons',
          topic:
            'Finding the area of a regular polygon by splitting it into congruent triangles and using trigonometry.',
          skills: ['int2.regular-polygon-area'],
        },
        {
          id: '8.3.1',
          title: 'Area Ratios of Similar Figures',
          topic: 'When figures are similar with scale factor k, their perimeters compare by k and their areas by k².',
          skills: ['geo.preserved-measures'],
        },
        {
          id: '8.3.2',
          title: 'Ratios of Similarity',
          topic: 'Using the ratios of sides, perimeters and areas of similar figures to find unknown measurements.',
          skills: ['geo.preserved-measures', 'int2.similar-triangles'],
        },
        {
          id: '8.4.1',
          title: 'A Special Ratio',
          topic:
            "Discovering π as the ratio of a circle's circumference to its diameter, and finding circumference and area.",
          skills: ['math7.circles'],
        },
        {
          id: '8.4.2',
          title: 'Arcs and Sectors',
          topic: "Finding arc length and sector area as a fraction of the whole circle's circumference and area.",
          skills: ['int2.arc-sector', 'geo.arc-sector'],
        },
        {
          id: '8.4.3',
          title: 'Circles in Context',
          topic: 'Solving real-world problems with circumference, area, arcs and sectors.',
          skills: ['math7.circles', 'int2.arc-sector'],
        },
      ],
    },
    {
      n: 9,
      title: 'Modeling with Functions',
      lessons: [
        {
          id: '9.1.1',
          title: 'Modeling Nonlinear Data',
          topic:
            'Choosing a function family, such as quadratic or exponential, that fits a set of data, and writing its equation.',
          skills: ['alg2.choose-model', 'alg2.model-predict'],
        },
        {
          id: '9.1.2',
          title: null,
          topic: 'Fitting a function to real data and using the model to make predictions.',
          skills: ['alg2.model-predict', 'alg2.choose-model', 'int2.quadratic-models'],
        },
        {
          id: '9.1.3',
          title: 'Graphing Form of a Quadratic Function',
          topic:
            'Writing quadratics in graphing form, y = a(x − h)² + k, and reading the vertex, stretch and direction from it.',
          skills: ['int2.transformations', 'alg1.vertex-form', 'int2.complete-the-square'],
        },
        {
          id: '9.1.4',
          title: 'Transforming the Absolute Value Function',
          topic: 'Shifting, stretching and reflecting the graph of y = |x|, using the same ideas as for parabolas.',
          skills: ['alg1.piecewise-functions', 'alg2.shifts-reflections', 'alg2.stretches'],
        },
        {
          id: '9.2.1',
          title: 'Quadratic Applications with Inequalities',
          topic:
            'Solving quadratic inequalities in context, using the graph to see where a parabola is above or below a value.',
          skills: ['int2.quadratic-inequalities', 'int2.quadratic-models'],
        },
        {
          id: '9.2.2',
          title: 'Solving Systems of Equations',
          topic: 'Solving systems that include a parabola and a line, both by graphing and with algebra.',
          skills: ['alg2.quadratic-systems', 'int1.solve-systems'],
        },
        {
          id: '9.3.1',
          title: 'Average Rate of Change and Projectile Motion',
          topic: 'Finding the average rate of change over an interval, such as the average speed of a thrown ball.',
          skills: ['alg1.rate-of-change', 'int2.quadratic-models'],
        },
        {
          id: '9.3.2',
          title: 'Comparing the Growth of Functions',
          topic:
            'Comparing how linear, quadratic and exponential functions grow, and seeing that exponential growth eventually overtakes the others.',
          skills: ['alg2.choose-model', 'math8.linear-nonlinear'],
        },
        {
          id: '9.3.3',
          title: 'Piecewise-Defined Functions',
          topic:
            'Writing, graphing and evaluating functions built from different rules on different parts of the domain.',
          skills: ['alg1.piecewise-functions'],
        },
        {
          id: '9.3.4',
          title: 'Combining Functions',
          topic:
            'Adding and subtracting functions to build a new function, and seeing how its graph relates to the originals.',
          skills: ['int1.combine-functions'],
        },
        {
          id: '9.4.1',
          title: 'Inverse Functions',
          topic: 'Undoing a function: finding and graphing its inverse, which swaps the inputs and outputs.',
          skills: ['int3.inverse-functions', 'pre.inverse-functions'],
        },
      ],
    },
    {
      n: 10,
      title: 'Circles and More',
      lessons: [
        {
          id: '10.1.1',
          title: 'The Equation of a Circle',
          topic: 'Using the Pythagorean theorem to write the equation of a circle from its center and radius.',
          skills: ['int2.circle-equation', 'geo.circle-equation'],
        },
        {
          id: '10.1.2',
          title: 'Completing the Square for Equations of Circles',
          topic: "Completing the square to rewrite a circle's equation and read off its center and radius.",
          skills: ['geo.circle-center-radius', 'int2.circle-equation'],
        },
        {
          id: '10.1.3',
          title: 'The Geometric Definition of a Parabola',
          topic:
            'A parabola as every point the same distance from a focus point and a directrix line, and writing its equation.',
          skills: ['int2.focus-directrix'],
        },
        {
          id: '10.2.1',
          title: 'Introduction to Chords',
          topic:
            'Chords of a circle: the perpendicular bisector of a chord passes through the center, and finding chord lengths.',
          skills: ['int2.chords'],
        },
        {
          id: '10.2.2',
          title: 'Angles and Arcs',
          topic: 'Relating central angles and inscribed angles to the arcs they intercept.',
          skills: ['int2.inscribed-angles', 'geo.inscribed-angles'],
        },
        {
          id: '10.2.3',
          title: 'Chords and Angles',
          topic:
            'Finding the angles and segment lengths formed when chords meet inside a circle, using inscribed angles and arcs.',
          skills: ['int2.intersecting-chords', 'geo.inscribed-angles', 'int2.inscribed-angles'],
        },
        {
          id: '10.2.4',
          title: 'Tangent Lines',
          topic: 'Tangent lines touch a circle at exactly one point and are perpendicular to the radius drawn there.',
          skills: ['int2.tangent-lines'],
        },
        {
          id: '10.2.5',
          title: 'Tangents and Arcs',
          topic:
            'Finding the angles and lengths formed by tangents and secants, and how they relate to the arcs they cut off.',
          skills: ['int2.tangents-secants', 'int2.tangent-lines'],
        },
      ],
    },
    {
      n: 11,
      title: 'Solids',
      lessons: [
        {
          id: '11.1.1',
          title: 'Prisms and Cylinders',
          topic: 'Finding the volume and surface area of prisms and cylinders.',
          skills: ['geo.volume', 'geo.surface-area', 'math8.volume'],
        },
        {
          id: '11.1.2',
          title: 'Volumes of Similar Solids',
          topic:
            'How the surface area and volume of a solid change when every length is enlarged by the same scale factor.',
          skills: ['int2.similar-solids', 'geo.volume'],
        },
        {
          id: '11.1.3',
          title: 'Ratios of Similarity',
          topic:
            'Using the ratios of lengths (k), areas (k²) and volumes (k³) of similar solids to find unknown measurements.',
          skills: ['int2.similar-solids', 'geo.preserved-measures'],
        },
        {
          id: '11.2.1',
          title: 'Volume of a Pyramid',
          topic:
            'Why a pyramid holds one third of the prism with the same base and height, and using that to find volumes.',
          skills: ['geo.volume'],
        },
        {
          id: '11.2.2',
          title: 'Surface Area and Volume of a Cone',
          topic:
            'The volume of a cone as one third of a cylinder, and its surface area from the radius and slant height.',
          skills: ['geo.volume', 'math8.volume', 'geo.surface-area'],
        },
        {
          id: '11.2.3',
          title: 'Surface Area and Volume of a Sphere',
          topic: 'Finding the volume and surface area of a sphere from its radius.',
          skills: ['math8.volume', 'geo.volume', 'geo.surface-area'],
        },
      ],
    },
    {
      n: 12,
      title: 'Counting and Closure',
      lessons: [
        {
          id: '12.1.1',
          title: 'The Fundamental Counting Principle',
          topic:
            'Counting outcomes by multiplying the number of choices at each stage, using decision charts and tree diagrams.',
          skills: ['pre.permutations-combinations'],
        },
        {
          id: '12.1.2',
          title: 'Permutations',
          topic: 'Counting arrangements where order matters, with factorials and the permutation formula.',
          skills: ['pre.permutations-combinations'],
        },
        {
          id: '12.1.3',
          title: 'Combinations',
          topic: 'Counting selections where order does not matter, with the combination formula.',
          skills: ['pre.permutations-combinations'],
        },
        {
          id: '12.1.4',
          title: 'Categorizing Counting Problems',
          topic:
            'Deciding whether a counting problem needs a permutation, a combination or the counting principle, then solving it.',
          skills: ['pre.permutations-combinations', 'pre.compound-probability'],
        },
        {
          id: '12.2.1',
          title: 'Using Geometry to Calculate Probabilities',
          topic:
            'Finding probabilities by comparing lengths or areas, such as the chance that a dart lands in a given region.',
          skills: ['int2.geometric-probability'],
        },
        {
          id: '12.2.2',
          title: 'Choosing a Model',
          topic:
            'Choosing the right tool, such as a tree, an area model or a counting method, to model and solve a probability problem.',
          skills: ['pre.compound-probability', 'pre.permutations-combinations', 'int2.compound-probability'],
        },
        {
          id: '12.2.3',
          title: 'The Golden Ratio',
          topic:
            'Investigating the golden ratio in rectangles and nature, and using a quadratic equation to find its exact value.',
          skills: ['int2.quadratic-formula'],
        },
        {
          id: '12.2.4',
          title: 'Some Challenging Probability Problems',
          topic:
            'Tackling harder probability problems that combine counting, conditional probability and expected value.',
          skills: [
            'pre.compound-probability',
            'int2.conditional-probability',
            'pre.permutations-combinations',
            'int2.expected-value',
          ],
        },
      ],
    },
  ],
});
