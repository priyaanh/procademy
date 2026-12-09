/* CPM Core Connections, Course 3, chapter by chapter. Titles are the book's table of contents; topics are our own
   one-line summaries; every lesson links to CPM's homework help for the real problems. See CPM.md. */
import { ACADEMY } from '../core/content.ts';

ACADEMY.cpmBook({
  id: 'cc3',
  title: 'Core Connections, Course 3',
  short: 'Course 3',
  band: 'Middle school',
  grade: 8,
  icon: 'CC3',
  hue: 265,
  homework: 'https://homework.cpm.org/category/CC/textbook/cc3',
  sources: [
    'https://mathleaks.com/study/core-connections-course-3',
    'https://mathleaks.com/study/core-connections-course-3/1-section-1-1',
    'https://mathleaks.com/study/core-connections-course-3/2-section-2-1',
    'https://mathleaks.com/study/core-connections-course-3/6-section-6-2',
    'https://cpm.org/wp-content/uploads/2026/08/CC3_GSS_by_Chapter.pdf',
    'https://homework.cpm.org/category/CC/textbook/cc3',
  ],
  chapters: [
    {
      n: 1,
      title: 'Problem Solving',
      lessons: [
        {
          id: '1.1.1',
          title: 'Interpreting Graphs',
          topic:
            'Reading a graph to decide which point or line matches each description, and explaining what the axes tell you.',
          skills: ['math8.interpret-graphs'],
        },
        {
          id: '1.1.2',
          title: 'Finding and Generalizing Patterns',
          topic:
            'Describing how a tile pattern grows from figure to figure, and using that growth to predict any figure.',
          skills: ['int1.arithmetic-sequences', 'g5.numerical-patterns'],
        },
        {
          id: '1.1.3',
          title: 'The Algebra Walk',
          topic:
            'Acting out a rule such as y = 2x + 1 as points on a giant grid, then plotting the points and seeing the line they make.',
          skills: ['g6.coordinate-plane', 'g6.evaluate-expressions'],
        },
        {
          id: '1.1.4',
          title: 'Collecting, Organizing, and Analyzing Data',
          topic:
            'Gathering paired measurements such as height and reach, graphing them on well-scaled axes, and looking for a trend.',
          skills: ['math8.scatter-plots', 'int1.scatter-association'],
        },
        {
          id: '1.2.1',
          title: 'Proportional Relationships with Graphs and Tables',
          topic:
            'Recognizing a proportional relationship from a table with a constant ratio, or a straight-line graph through the origin.',
          skills: ['math7.proportional-table', 'math7.constant-k', 'g6.ratio-tables'],
        },
        {
          id: '1.2.2',
          title: 'Strategies for Solving Proportional Relationships',
          topic: 'Solving proportion problems with tables, unit rates, scaling up or down, and equal ratios.',
          skills: ['g6.ratio-tables', 'math7.unit-rate', 'math7.constant-k', 'g6.unit-rates'],
        },
      ],
    },
    {
      n: 2,
      title: 'Simplifying with Variables',
      lessons: [
        {
          id: '2.1.1',
          title: 'Exploring Variables and Expressions',
          topic:
            'Using algebra tiles to see what a variable stands for, and writing the perimeter of tile shapes as an expression.',
          skills: ['g6.write-expressions', 'math7.combine-like-terms'],
        },
        {
          id: '2.1.2',
          title: 'Simplifying Expressions by Combining Like Terms',
          topic:
            'Simplifying expressions by grouping tiles of the same shape, so x², x and unit terms are combined separately.',
          skills: ['math7.combine-like-terms', 'alg1.combine-like-terms'],
        },
        {
          id: '2.1.3',
          title: 'Writing Algebraic Expressions',
          topic:
            'Writing expressions for collections of tiles and for perimeters, then evaluating them for given values of x.',
          skills: ['g6.write-expressions', 'g6.evaluate-expressions', 'math7.combine-like-terms'],
        },
        {
          id: '2.1.4',
          title: 'Using Zero to Simplify Algebraic Expressions',
          topic: 'Using zero pairs, a tile and its opposite, to simplify expressions that have negative terms.',
          skills: ['math7.combine-like-terms', 'math7.add-negatives', 'math7.sub-negatives'],
        },
        {
          id: '2.1.5',
          title: 'Using Algebra Tiles to Simplify Algebraic Expressions',
          topic: 'Building expressions on an expression mat with positive and negative regions, then simplifying them.',
          skills: ['math7.combine-like-terms', 'math7.distribute'],
        },
        {
          id: '2.1.6',
          title: 'Using Algebra Tiles to Compare Expressions',
          topic:
            'Simplifying both sides of a comparison mat with legal moves to decide which expression is greater, or if it depends on x.',
          skills: ['math7.combine-like-terms', 'g6.inequalities'],
        },
        {
          id: '2.1.7',
          title: 'Simplifying and Recording Work',
          topic:
            'Writing down each legal move in symbols so two expressions can be compared and simplified without tiles.',
          skills: ['math7.combine-like-terms', 'alg1.combine-like-terms'],
        },
        {
          id: '2.1.8',
          title: 'Using Algebra Tiles to Solve for x',
          topic:
            'Solving an equation on an equation mat by removing equal tiles and zero pairs from both sides until x is alone.',
          skills: ['math7.two-step-equations', 'math8.variables-both-sides', 'g6.one-step-equations'],
        },
        {
          id: '2.1.9',
          title: 'More Solving Equations',
          topic:
            'Solving equations with x on both sides, recording the steps, and checking the answer by substituting it back in.',
          skills: ['math8.variables-both-sides', 'alg1.multi-step-equations', 'math7.two-step-equations'],
        },
      ],
    },
    {
      n: 3,
      title: 'Graphs and Equations',
      lessons: [
        {
          id: '3.1.1',
          title: 'Extending Patterns and Finding Rules',
          topic: 'Finding the rule for a growing pattern and showing it as a table, a graph and an equation.',
          skills: ['int1.arithmetic-sequences', 'g5.numerical-patterns', 'int1.linear-equations'],
        },
        {
          id: '3.1.2',
          title: 'Using Tables, Graphs, and Rules to Make Predictions',
          topic:
            'Using a table, a graph or a rule to predict values far along a pattern, and seeing which way is quickest.',
          skills: ['int1.arithmetic-sequences', 'g6.evaluate-expressions', 'int1.evaluate-functions'],
        },
        {
          id: '3.1.3',
          title: 'Using a Graphing Calculator and Identifying Solutions',
          topic:
            'Graphing rules on a calculator and seeing that each point on the graph is a solution that makes the rule true.',
          skills: ['math8.point-on-line', 'int1.evaluate-functions', 'g6.evaluate-expressions'],
        },
        {
          id: '3.1.4',
          title: 'Completing Tables and Drawing Graphs',
          topic:
            'Filling in an x→y table from a rule, including negative inputs, and plotting the points to draw the graph.',
          skills: ['g6.evaluate-expressions', 'math7.order-ops-negatives', 'g6.coordinate-plane'],
        },
        {
          id: '3.1.5',
          title: 'Graphs, Tables, and Rules',
          topic:
            'Connecting a rule with its table and graph, and finding the rule when you are given only a table or a graph.',
          skills: [
            'int1.linear-equations',
            'math8.linear-nonlinear',
            'math8.slope-intercept-form',
            'math8.graph-lines',
          ],
        },
        {
          id: '3.1.6',
          title: 'Complete Graphs',
          topic:
            'Making a complete graph: labeled axes with an even scale, accurately plotted points, and the line or curve through them.',
          skills: ['math7.axis-scales', 'g6.coordinate-plane'],
        },
        {
          id: '3.1.7',
          title: 'Identifying Common Graphing Errors',
          topic:
            'Finding and fixing common graphing mistakes, such as uneven scales, misplotted points and unlabeled axes.',
          skills: ['math7.axis-scales', 'g6.coordinate-plane'],
        },
        {
          id: '3.2.1',
          title: 'Solving Equations and Checking Solutions',
          topic: 'Solving equations with variables on both sides and checking the answer in the original equation.',
          skills: ['math8.variables-both-sides', 'alg1.multi-step-equations', 'int1.multistep-equations'],
        },
        {
          id: '3.2.2',
          title: 'Determining the Number of Solutions',
          topic: 'Recognizing when an equation has exactly one solution, no solution, or infinitely many solutions.',
          skills: ['math8.number-of-solutions', 'alg1.multi-step-equations'],
        },
        {
          id: '3.2.3',
          title: 'Solving Equations to Solve Problems',
          topic:
            'Choosing a variable, writing an equation for a word problem, solving it, and answering the question asked.',
          skills: ['math7.two-step-equations', 'math8.variables-both-sides', 'int1.multistep-equations'],
        },
        {
          id: '3.2.4',
          title: 'More Solving Equations to Solve Problems',
          topic:
            'Writing and solving equations for more word problems, such as finding when two changing amounts are equal.',
          skills: ['math8.variables-both-sides', 'math7.two-step-equations', 'alg1.multi-step-equations'],
        },
        {
          id: '3.2.5',
          title: 'Distributive Property Equations',
          topic: 'Using the distributive property to remove parentheses before solving an equation.',
          skills: ['math8.distributive-equations', 'math7.distribute', 'int1.multistep-equations'],
        },
      ],
    },
    {
      n: 4,
      title: 'Multiple Representations',
      lessons: [
        {
          id: '4.1.1',
          title: 'Finding Connections Between Representations',
          topic:
            'Linking a tile pattern to its table, graph and rule, and finding the growth and the starting amount in each one.',
          skills: ['int1.linear-equations', 'int1.arithmetic-sequences', 'math8.slope-intercept-form'],
        },
        {
          id: '4.1.2',
          title: 'Seeing Growth in Different Representations',
          topic: 'Finding how fast a linear pattern grows from its figures, its table, its graph and its rule.',
          skills: ['math8.slope', 'int1.slope', 'math8.linear-nonlinear'],
        },
        {
          id: '4.1.3',
          title: 'Connecting Linear Rules and Graphs',
          topic:
            'Seeing how the numbers in a rule such as y = 3x + 2 set the steepness of the line and where it crosses the y-axis.',
          skills: ['math8.graph-lines', 'math8.slope-intercept-form', 'int1.interpret-linear'],
        },
        {
          id: '4.1.4',
          title: 'y = mx + b',
          topic: 'Writing linear rules in the form y = mx + b, where m is the growth rate and b is the starting value.',
          skills: ['math8.slope-intercept-form', 'int1.linear-equations', 'int1.interpret-linear'],
        },
        {
          id: '4.1.5',
          title: 'What are the connections?',
          topic:
            'Moving between the situation, table, graph and rule of a line, and checking whether a point lies on it.',
          skills: ['math8.slope-intercept-form', 'math8.point-on-line', 'int1.linear-equations', 'math8.slope'],
        },
        {
          id: '4.1.6',
          title: 'Graphing a Line Without an x-y Table',
          topic:
            'Graphing a line straight from y = mx + b: plot the y-intercept, then use the slope to step to more points.',
          skills: ['math8.graph-lines', 'math8.slope-intercept-form'],
        },
        {
          id: '4.1.7',
          title: 'Completing the Web',
          topic:
            'Given one representation of a linear relationship (situation, table, graph or rule), creating the other three.',
          skills: ['math8.slope-intercept-form', 'int1.linear-equations', 'int1.interpret-linear', 'math8.slope'],
        },
      ],
    },
    {
      n: 5,
      title: 'Systems of Equations',
      lessons: [
        {
          id: '5.1.1',
          title: 'Working with Multi-Variable Equations',
          topic:
            'Solving an equation with two or more variables for one of them, such as rewriting 3x + y = 7 as y = −3x + 7.',
          skills: ['alg1.literal-equations', 'int1.literal-equations'],
        },
        {
          id: '5.1.2',
          title: 'Solving Equations with Fractions',
          topic:
            'Clearing the fractions from an equation by multiplying both sides by a common denominator, then solving.',
          skills: ['math7.fraction-busters', 'math7.two-step-equations'],
        },
        {
          id: '5.2.1',
          title: 'Introduction to Systems of Equations',
          topic:
            'Using tables and graphs to find when two linear relationships are equal: the point where their lines cross.',
          skills: ['math8.solve-systems', 'alg1.solve-systems'],
        },
        {
          id: '5.2.2',
          title: 'Writing Rules from Word Problems',
          topic: 'Writing two equations from a word problem and solving them together to answer the question.',
          skills: ['int1.systems-word-problems', 'alg1.solve-systems'],
        },
        {
          id: '5.2.3',
          title: 'Solving Systems Algebraically',
          topic:
            'Solving a system by setting the two expressions for y equal to each other, solving for x, then finding y.',
          skills: ['math8.solve-systems', 'int1.solve-systems', 'alg1.solve-systems'],
        },
        {
          id: '5.2.4',
          title: 'Strategies for Solving Systems',
          topic:
            'Choosing a strategy for a system, rewriting equations first when needed, and spotting systems with no or many solutions.',
          skills: ['math8.solve-systems', 'math8.systems-solutions', 'int1.solve-systems'],
        },
      ],
    },
    {
      n: 6,
      title: 'Transformations and Similarity',
      lessons: [
        {
          id: '6.1.1',
          title: 'Rigid Transformations',
          topic:
            'Sliding, flipping and turning shapes (translations, reflections and rotations) and seeing that size and shape stay the same.',
          skills: ['math8.transformations', 'geo.rigid-transformations'],
        },
        {
          id: '6.1.2',
          title: 'How can I move a shape on a grid?',
          topic:
            'Translating, reflecting and rotating shapes on a coordinate grid and finding the new coordinates of each vertex.',
          skills: ['math8.transformations', 'geo.translations', 'geo.reflections', 'geo.rotations'],
        },
        {
          id: '6.1.3',
          title: 'Describing Transformations',
          topic:
            'Describing a transformation precisely, in words and with a coordinate rule such as (x, y) → (x + 3, y − 2).',
          skills: ['geo.translations', 'math8.transformations', 'geo.reflections', 'geo.rotations'],
        },
        {
          id: '6.1.4',
          title: 'Using Rigid Transformations',
          topic:
            'Using a sequence of rigid transformations to move one shape exactly onto another, showing the two are congruent.',
          skills: ['geo.rigid-transformations', 'math8.transformations', 'int1.transformations'],
        },
        {
          id: '6.2.1',
          title: 'Multiplication and Dilation',
          topic:
            'Dilating a shape by multiplying its coordinates by a scale factor, which enlarges or shrinks it without changing its shape.',
          skills: ['geo.dilations', 'math7.scale-drawings'],
        },
        {
          id: '6.2.2',
          title: 'How do shapes change?',
          topic:
            'Comparing a shape with its dilation: the angles stay the same while every side grows or shrinks by the same factor.',
          skills: ['geo.dilations', 'geo.preserved-measures'],
        },
        {
          id: '6.2.3',
          title: 'Are they similar?',
          topic:
            'Deciding whether two shapes are similar by checking for matching angles and one common scale factor between sides.',
          skills: ['geo.similar-triangles', 'geo.dilations'],
        },
        {
          id: '6.2.4',
          title: 'Similar Figures and Transformations',
          topic: 'Showing that one figure is similar to another with a sequence of rigid moves followed by a dilation.',
          skills: ['geo.preserved-measures', 'geo.rigid-transformations', 'geo.dilations'],
        },
        {
          id: '6.2.5',
          title: 'Working With Corresponding Sides',
          topic:
            'Matching corresponding sides of similar shapes and using the scale factor or a proportion to find a missing length.',
          skills: ['int2.similar-triangles', 'geo.similar-triangles', 'math7.scale-drawings'],
        },
        {
          id: '6.2.6',
          title: 'Solving Problems Involving Similar Shapes',
          topic:
            'Using similar shapes and scale factors to solve problems, such as finding a length that is hard to measure directly.',
          skills: ['int2.similar-triangles', 'math7.scale-drawings', 'geo.similar-triangles'],
        },
      ],
    },
    {
      n: 7,
      title: 'Slope and Association',
      lessons: [
        {
          id: '7.1.1',
          title: 'Circle Graphs',
          topic:
            'Showing how a whole splits into categories with a circle graph, and finding the percent and central angle of each part.',
          skills: ['math8.circle-graphs', 'math7.percent-of'],
        },
        {
          id: '7.1.2',
          title: 'Organizing Data in a Scatterplot',
          topic:
            'Deciding which variable is independent and which is dependent, then plotting paired data on a scatterplot.',
          skills: ['math8.scatter-plots', 'int1.scatter-association'],
        },
        {
          id: '7.1.3',
          title: 'Identifying and Describing Association',
          topic:
            'Describing the association in a scatterplot as positive, negative or none, linear or not, strong or weak, and noting outliers.',
          skills: ['math8.scatter-plots', 'int1.scatter-association'],
        },
        {
          id: '7.2.1',
          title: 'y = mx + b Revised',
          topic:
            'Writing the y = mx + b equation of a line, such as a trend line, by reading its starting value and growth from the graph.',
          skills: ['math8.trend-lines', 'math8.graph-lines', 'math8.slope-intercept-form', 'int1.interpret-linear'],
        },
        {
          id: '7.2.2',
          title: 'Slope',
          topic:
            'Measuring the steepness of a line as slope: vertical change divided by horizontal change, negative when the line falls.',
          skills: ['math8.slope', 'alg1.slope', 'int1.slope'],
        },
        {
          id: '7.2.3',
          title: 'Slope in Different Representations',
          topic: 'Finding slope from a graph, a table, two points or an equation, and reading it as a rate of change.',
          skills: ['math8.slope', 'int1.slope', 'alg1.slope', 'int1.interpret-linear'],
        },
        {
          id: '7.2.4',
          title: 'More About Slope',
          topic:
            'Using slope as a rate of change in situations, and comparing how steep lines are across graphs, tables and rules.',
          skills: ['math8.slope', 'int1.interpret-linear', 'alg1.slope'],
        },
        {
          id: '7.2.5',
          title: 'Proportional Equations',
          topic: 'Writing proportional relationships as y = kx: lines through the origin whose slope is the unit rate.',
          skills: ['math7.constant-k', 'math7.proportional-table', 'math8.slope'],
        },
        {
          id: '7.3.1',
          title: 'Using Equations to Make Predictions',
          topic: 'Placing a line of best fit on a scatterplot, writing its equation, and using it to make predictions.',
          skills: ['math8.trend-lines', 'int1.interpret-linear', 'int1.linear-equations'],
        },
        {
          id: '7.3.2',
          title: 'Describing Association Fully',
          topic:
            'Describing an association completely: form, direction, strength and outliers, plus what the trend line’s slope means.',
          skills: ['int1.scatter-association', 'math8.scatter-plots', 'int1.interpret-linear', 'math8.trend-lines'],
        },
        {
          id: '7.3.3',
          title: 'Association Between Categorical Variables',
          topic:
            'Organizing categorical data in a two-way table and using row or column percents to judge whether there is an association.',
          skills: ['math8.two-way-tables', 'int2.conditional-probability'],
        },
      ],
    },
    {
      n: 8,
      title: 'Exponents and Functions',
      lessons: [
        {
          id: '8.1.1',
          title: 'Patterns of Growth in Tables and Graphs',
          topic:
            'Comparing patterns that grow by adding the same amount with patterns that grow by multiplying, in tables and graphs.',
          skills: ['math8.linear-nonlinear', 'int1.exponential-from-table', 'alg1.sequences'],
        },
        {
          id: '8.1.2',
          title: 'Compound Interest',
          topic:
            'Comparing simple and compound interest, and using a multiplier to find how money grows year after year.',
          skills: ['alg1.exponential-growth-decay', 'int1.exponential-growth-decay', 'math7.percent-change'],
        },
        {
          id: '8.1.3',
          title: 'Linear and Exponential Growth',
          topic:
            'Telling linear from exponential growth in tables, graphs, situations and equations such as y = 3(2)ˣ.',
          skills: [
            'math8.linear-nonlinear',
            'int1.exponential-from-table',
            'int1.exponential-growth-decay',
            'alg1.sequences',
          ],
        },
        {
          id: '8.2.1',
          title: 'Exponents and Scientific Notation',
          topic:
            'Writing very large numbers with powers of ten and in scientific notation, and changing them back to standard form.',
          skills: ['math8.scientific-notation', 'g5.powers-of-ten'],
        },
        {
          id: '8.2.2',
          title: 'Exponents Rules',
          topic:
            'Finding the rules for multiplying and dividing powers with the same base, and for raising a power to a power.',
          skills: ['math8.exponent-properties', 'alg1.exponent-properties'],
        },
        {
          id: '8.2.3',
          title: 'Negative Exponents',
          topic: 'Making sense of zero and negative exponents by extending patterns of powers, for example 2⁻³ = 1/8.',
          skills: ['math8.negative-exponents', 'math8.exponent-properties'],
        },
        {
          id: '8.2.4',
          title: 'Operations with Scientific Notation',
          topic:
            'Multiplying and dividing numbers written in scientific notation, including very small numbers with negative powers of ten.',
          skills: ['math8.scientific-notation', 'math8.negative-exponents'],
        },
        {
          id: '8.3.1',
          title: 'Functions in Graphs and Tables',
          topic:
            'Deciding whether a relationship is a function, where each input has exactly one output, from a table, a graph or points.',
          skills: ['math8.recognize-functions', 'int1.function-or-not', 'math8.linear-nonlinear'],
        },
      ],
    },
    {
      n: 9,
      title: 'Angles and the Pythagorean Theorem',
      lessons: [
        {
          id: '9.1.1',
          title: 'Parallel Line Angle Pair Relationships',
          topic:
            'Finding the angles made when a transversal crosses parallel lines: corresponding, alternate interior and same-side angles.',
          skills: ['geo.angle-relationships', 'math7.angle-pairs'],
        },
        {
          id: '9.1.2',
          title: 'Finding Unknown Angles in Triangles',
          topic:
            'Using the fact that the angles of a triangle add to 180° to find missing angles, sometimes by writing an equation.',
          skills: ['math8.triangle-angles', 'math7.angle-pairs', 'geo.angle-relationships'],
        },
        {
          id: '9.1.3',
          title: 'Exterior Angles in Triangles',
          topic:
            'Seeing that an exterior angle of a triangle equals the sum of the two interior angles that are not next to it.',
          skills: ['math8.triangle-angles', 'geo.angle-relationships'],
        },
        {
          id: '9.1.4',
          title: 'AA Triangle Similarity',
          topic:
            'Showing two triangles are similar when two pairs of angles are equal, then using that to find missing sides.',
          skills: ['geo.similar-triangles', 'int2.similar-triangles'],
        },
        {
          id: '9.2.1',
          title: 'Side Lengths and Triangles',
          topic:
            'Exploring which sets of three side lengths can make a triangle, and how the longest side compares with the other two.',
          skills: ['math7.triangle-inequality', 'math8.pythagorean-converse'],
        },
        {
          id: '9.2.2',
          title: 'Pythagorean Theorem',
          topic: 'Discovering that a² + b² = c² in every right triangle, and using it to find a missing side length.',
          skills: ['math8.pythagorean-theorem', 'int2.pythagorean-theorem', 'geo.pythagorean-special'],
        },
        {
          id: '9.2.3',
          title: 'Understanding Square Root',
          topic:
            'Understanding a square root as the side length of a square with a given area, and estimating roots between whole numbers.',
          skills: ['math8.roots'],
        },
        {
          id: '9.2.4',
          title: 'Real Numbers',
          topic:
            'Sorting numbers into rational and irrational, and seeing that rational numbers have decimals that end or repeat.',
          skills: ['math7.repeating-decimals', 'alg1.rational-irrational', 'math8.roots'],
        },
        {
          id: '9.2.5',
          title: 'Applications of the Pythagorean Theorem',
          topic:
            'Using the Pythagorean theorem in real problems, such as ladders and the distance between two points on a grid.',
          skills: ['math8.pythagorean-theorem', 'int2.pythagorean-theorem', 'geo.distance-midpoint'],
        },
        {
          id: '9.2.6',
          title: 'Pythagorean Theorem in Three Dimensions',
          topic:
            'Using the Pythagorean theorem twice to find a length in a solid, such as the diagonal from corner to corner of a box.',
          skills: ['math8.pythagorean-3d', 'math8.pythagorean-theorem'],
        },
        {
          id: '9.2.7',
          title: 'Pythagorean Theorem Proofs',
          topic:
            'Explaining why the Pythagorean theorem is true with area diagrams, and using its converse to test whether a triangle is a right triangle.',
          skills: ['math8.pythagorean-converse', 'math8.pythagorean-theorem'],
        },
      ],
    },
    {
      n: 10,
      title: 'Surface Area and Volume',
      lessons: [
        {
          id: '10.1.1',
          title: 'Cube Roots',
          topic:
            'Finding a cube root as the edge length of a cube with a given volume, and estimating cube roots that are not whole.',
          skills: ['math8.roots'],
        },
        {
          id: '10.1.2',
          title: 'Surface Area and Volume of a Cylinder',
          topic:
            'Finding a cylinder’s volume as base area times height, and its surface area from the two circles and the wrapped rectangle.',
          skills: ['math8.volume', 'geo.surface-area', 'geo.volume', 'math7.circles'],
        },
        {
          id: '10.1.3',
          title: 'Volumes of Cones and Pyramids',
          topic:
            'Seeing that a cone or pyramid holds one third of the matching cylinder or prism, and using that to find its volume.',
          skills: ['math8.volume', 'geo.volume', 'int3.volume-cavalieri'],
        },
        {
          id: '10.1.4',
          title: 'Volume of a Sphere',
          topic:
            'Finding the volume of a sphere with V = (4/3)πr³, and comparing it with a cylinder and a cone of the same size.',
          skills: ['math8.volume', 'geo.volume'],
        },
        {
          id: '10.1.5',
          title: 'Applications of Volume',
          topic:
            'Solving real problems with the volumes of cylinders, cones and spheres, including very large or small measurements.',
          skills: ['math8.volume', 'geo.volume', 'int3.volume-cavalieri'],
        },
      ],
    },
  ],
});
