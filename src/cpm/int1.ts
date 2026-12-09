/* CPM Core Connections Integrated I, chapter by chapter. Titles are the book's table of contents; topics are our own
   one-line summaries; every lesson links to CPM's homework help for the real problems. See CPM.md. */
import { ACADEMY } from '../core/content.ts';

ACADEMY.cpmBook({
  id: 'int1',
  title: 'Core Connections Integrated I',
  short: 'Integrated I',
  band: 'High school',
  grade: 9,
  icon: 'INT1',
  hue: 190,
  homework: 'https://homework.cpm.org/category/CCI_CT/textbook/int1',
  sources: [
    'https://mathleaks.com/study/core-connections-integrated-1-2013',
    'https://mathleaks.com/study/core-connections-integrated-1-2013/2-section-2-1',
    'https://homework.cpm.org/category/CCI_CT/textbook/int1',
  ],
  chapters: [
    {
      n: 1,
      title: 'Functions',
      lessons: [
        {
          id: '1.1.1',
          title: 'Solving Puzzles in Teams',
          topic:
            'Working through a puzzle with a team: sharing ideas, explaining your reasoning and checking each other’s work.',
          skills: ['logic.matching', 'logic.ordering', 'g6.logic-puzzles'],
        },
        {
          id: '1.1.2',
          title: 'Investigating the Growth of Patterns',
          topic:
            'Describing how a tile pattern grows from one figure to the next, and predicting later figures from that growth.',
          skills: ['int1.arithmetic-sequences', 'math8.linear-nonlinear'],
        },
        {
          id: '1.1.3',
          title: 'Multiple Representations of Functions',
          topic:
            'Linking the same relationship as a pattern, a table, a graph and a rule, and moving from one to another.',
          skills: ['int1.evaluate-functions', 'math8.linear-nonlinear'],
        },
        {
          id: '1.2.1',
          title: 'Function Machines',
          topic:
            'Treating a rule as a machine that turns each input into an output, and chaining machines so one output feeds the next.',
          skills: ['int1.evaluate-functions', 'alg1.function-notation', 'pre.composite-functions'],
        },
        {
          id: '1.2.2',
          title: 'Functions',
          topic:
            'Deciding whether a relationship is a function (each input has exactly one output) and writing it with f(x) notation.',
          skills: ['int1.function-or-not', 'math8.recognize-functions', 'alg1.function-notation'],
        },
        {
          id: '1.2.3',
          title: 'Domain and Range',
          topic:
            'Finding the domain (all possible inputs) and range (all possible outputs) of a function from its graph, table or rule.',
          skills: ['int1.domain-range', 'alg1.domain-range'],
        },
        {
          id: '1.3.1',
          title: 'Rewriting Expressions With Exponents',
          topic:
            'Using the laws of exponents to multiply, divide and raise powers to powers, and to simplify expressions.',
          skills: ['math8.exponent-properties', 'alg1.exponent-properties'],
        },
        {
          id: '1.3.2',
          title: 'Zero and Negative Exponents',
          topic: 'Why any nonzero number to the zero power is 1, and rewriting negative exponents as fractions.',
          skills: ['math8.negative-exponents', 'alg1.exponent-properties', 'math8.exponent-properties'],
        },
      ],
    },
    {
      n: 2,
      title: 'Linear Functions',
      lessons: [
        {
          id: '2.1.1',
          title: 'Seeing Growth in Linear Functions',
          topic:
            'Spotting the constant growth and the starting amount of a linear pattern in its figures, table, graph and rule.',
          skills: ['int1.interpret-linear', 'int1.linear-equations', 'math8.slope-intercept-form'],
        },
        {
          id: '2.1.2',
          title: 'Comparing Δy and Δx',
          topic: 'Drawing slope triangles on a line and comparing the vertical change to the horizontal change.',
          skills: ['int1.slope', 'math8.slope', 'alg1.slope'],
        },
        {
          id: '2.1.3',
          title: 'Slope',
          topic: 'Finding the slope of a line as Δy ÷ Δx, and what positive, negative and zero slopes look like.',
          skills: ['int1.slope', 'alg1.slope', 'math8.slope'],
        },
        {
          id: '2.1.4',
          title: 'y = mx + b and More on Slope',
          topic:
            'Graphing a line from y = mx + b using the y-intercept and slope, including lines with zero and undefined slope.',
          skills: ['math8.slope-intercept-form', 'int1.linear-equations', 'int1.slope'],
        },
        {
          id: '2.2.1',
          title: 'Modeling Linear Functions',
          topic: 'Writing a linear rule for a real situation that has a starting amount and a steady rate of change.',
          skills: ['int1.interpret-linear', 'int1.linear-equations'],
        },
        {
          id: '2.2.2',
          title: 'Rate of Change',
          topic:
            'Reading slope as a rate of change with units, such as dollars per hour, from tables, graphs and stories.',
          skills: ['int1.interpret-linear', 'int1.slope', 'alg1.rate-of-change'],
        },
        {
          id: '2.2.3',
          title: 'Equations of Lines in a Situation',
          topic:
            'Using two facts from a story to find the slope and starting value, then writing and using the equation of the line.',
          skills: ['int1.linear-equations', 'int1.interpret-linear'],
        },
        {
          id: '2.2.4',
          title: 'Dimensional Analysis',
          topic: 'Converting units and rates by multiplying by conversion fractions so the unwanted units cancel.',
          skills: ['alg1.unit-conversion'],
        },
        {
          id: '2.3.1',
          title: 'Writing the Equation of a Line Given the Slope and a Point',
          topic: 'Finding b in y = mx + b when you know the slope and one point the line passes through.',
          skills: ['int1.linear-equations', 'alg1.linear-forms', 'math8.slope-intercept-form'],
        },
        {
          id: '2.3.2',
          title: 'Writing the Equation of a Line Through Two Points',
          topic:
            'Finding the slope from two points, then the y-intercept, to write the equation of the line through them.',
          skills: ['int1.linear-equations', 'math8.slope-intercept-form', 'int1.slope', 'alg1.linear-forms'],
        },
        {
          id: '2.3.3',
          title: 'Writing y = mx + b from Graphs and Tables',
          topic: 'Reading the slope and y-intercept off a graph or a table and writing the line’s equation.',
          skills: ['int1.linear-equations', 'math8.slope-intercept-form', 'int1.slope'],
        },
      ],
    },
    {
      n: 3,
      title: 'Transformations and Solving',
      lessons: [
        {
          id: '3.1.1',
          title: 'Spatial Visualization and Reflections',
          topic:
            'Picturing how a shape flips across a line of reflection, and finding the image of a figure after a reflection.',
          skills: ['geo.reflections', 'int1.transformations', 'math8.transformations'],
        },
        {
          id: '3.1.2',
          title: 'Rotations and Translations',
          topic: 'Turning a figure about a point and sliding it in a direction, and finding where each vertex lands.',
          skills: ['geo.rotations', 'geo.translations', 'int1.transformations', 'math8.transformations'],
        },
        {
          id: '3.1.3',
          title: 'Slopes of Parallel and Perpendicular Lines',
          topic: 'Parallel lines have equal slopes; perpendicular lines have slopes that are opposite reciprocals.',
          skills: ['alg1.parallel-perpendicular', 'geo.parallel-perpendicular'],
        },
        {
          id: '3.1.4',
          title: 'Defining Rigid Transformations',
          topic:
            'Describing reflections, rotations and translations precisely, and seeing that they keep lengths and angles the same.',
          skills: ['geo.rigid-transformations', 'geo.preserved-measures', 'int1.transformations'],
        },
        {
          id: '3.1.5',
          title: 'Using Transformations to Create Polygons',
          topic: 'Reflecting or rotating a triangle to build new polygons, and naming the shapes that result.',
          skills: ['geo.rigid-transformations', 'int1.transformations'],
        },
        {
          id: '3.1.6',
          title: 'Symmetry',
          topic:
            'Finding lines of reflection symmetry and the turns that give rotation symmetry in shapes and designs.',
          skills: ['int1.symmetry'],
        },
        {
          id: '3.2.1',
          title: 'Modeling Area and Perimeter with Algebra Tiles',
          topic:
            'Using algebra tiles to write expressions for area and perimeter, and combining like terms to simplify them.',
          skills: ['alg1.combine-like-terms', 'math7.combine-like-terms'],
        },
        {
          id: '3.2.2',
          title: 'Exploring an Area Model',
          topic: 'Using a rectangle area model to show that a product like (x + 3)(x + 2) equals a sum of parts.',
          skills: ['alg1.multiply-binomials', 'math7.distribute', 'alg1.distribute'],
        },
        {
          id: '3.2.3',
          title: 'Multiplying Polynomials and the Distributive Property',
          topic: 'Multiplying binomials and longer polynomials with generic rectangles or the distributive property.',
          skills: ['alg1.multiply-binomials', 'alg2.multiply-polynomials', 'alg1.distribute'],
        },
        {
          id: '3.3.1',
          title: 'Multiple Methods for Solving Equations',
          topic:
            'Solving linear equations several ways, such as balancing both sides or undoing steps, and checking the answer.',
          skills: [
            'int1.multistep-equations',
            'math8.variables-both-sides',
            'alg1.multi-step-equations',
            'math8.distributive-equations',
          ],
        },
        {
          id: '3.3.2',
          title: 'Fraction Busters',
          topic:
            'Clearing the fractions from an equation by multiplying both sides by a common denominator, then solving.',
          skills: ['math7.fraction-busters'],
        },
        {
          id: '3.3.3',
          title: 'Solving Exponential and Complex Equations',
          topic:
            'Solving equations by rewriting both sides as powers of the same base, and untangling longer equations step by step.',
          skills: ['int1.exponential-equations', 'int1.multistep-equations'],
        },
      ],
    },
    {
      n: 4,
      title: 'Modeling Two-Variable Data',
      lessons: [
        {
          id: '4.1.1',
          title: 'Line of Best Fit',
          topic: 'Drawing a line that best fits the points on a scatter plot and using it to describe the trend.',
          skills: ['int1.scatter-association', 'math8.scatter-plots', 'int1.interpret-linear'],
        },
        {
          id: '4.1.2',
          title: 'Residuals',
          topic:
            'Measuring how far a data point is from the model: a residual is the actual value minus the predicted value.',
          skills: ['int1.residuals'],
        },
        {
          id: '4.1.3',
          title: 'Upper and Lower Bounds',
          topic:
            'Using the residuals to give a range above and below a prediction where the true value is likely to fall.',
          skills: ['int1.residuals'],
        },
        {
          id: '4.1.4',
          title: 'Least Squares Regression Line',
          topic:
            'Finding the least squares regression line for data with a calculator and explaining its slope and y-intercept.',
          skills: ['int1.least-squares', 'int1.interpret-linear'],
        },
        {
          id: '4.2.1',
          title: 'Residual Plots',
          topic:
            'Graphing the residuals to judge whether a straight line is a good model: random scatter is good, a curve is not.',
          skills: ['int1.residual-plots', 'int1.residuals'],
        },
        {
          id: '4.2.2',
          title: 'Correlation',
          topic: 'Using the correlation coefficient r to describe the direction and strength of a linear association.',
          skills: ['int1.correlation', 'int1.scatter-association', 'math8.scatter-plots'],
        },
        {
          id: '4.2.3',
          title: 'Association is Not Causation',
          topic:
            'Why two variables can be strongly associated without one causing the other, and looking for lurking variables.',
          skills: ['int1.correlation', 'int1.scatter-association'],
        },
        {
          id: '4.2.4',
          title: 'Interpreting Correlation in Context',
          topic:
            'Describing form, direction, strength and outliers of a scatter plot, and explaining the model’s numbers in context.',
          skills: ['int1.correlation', 'int1.least-squares', 'int1.scatter-association', 'int1.interpret-linear'],
        },
      ],
    },
    {
      n: 5,
      title: 'Sequences',
      lessons: [
        {
          id: '5.1.1',
          title: 'Representing Exponential Growth',
          topic: 'Modeling a quantity that multiplies by the same factor each step with a table, a graph and a rule.',
          skills: ['int1.exponential-growth-decay', 'int1.geometric-sequences'],
        },
        {
          id: '5.1.2',
          title: 'Rebound Ratios',
          topic:
            'Measuring how high a ball bounces compared with its drop height, and using that ratio to predict bounces.',
          skills: ['int1.geometric-sequences', 'int1.exponential-from-table'],
        },
        {
          id: '5.1.3',
          title: 'The Bouncing Ball and Exponential Decay',
          topic:
            'Modeling the shrinking heights of a bouncing ball as exponential decay with a multiplier less than 1.',
          skills: ['int1.exponential-growth-decay', 'int1.geometric-sequences'],
        },
        {
          id: '5.2.1',
          title: 'Generating and Investigating Sequences',
          topic:
            'Building sequences from a starting term and a rule, and telling arithmetic sequences from geometric ones.',
          skills: ['int1.arithmetic-sequences', 'int1.geometric-sequences', 'alg1.sequences'],
        },
        {
          id: '5.2.2',
          title: 'Generalizing Arithmetic Sequences',
          topic:
            'Writing an explicit rule for the nth term of an arithmetic sequence from its first term and common difference.',
          skills: ['int1.arithmetic-sequences', 'alg1.sequences'],
        },
        {
          id: '5.2.3',
          title: 'Recursive Sequences',
          topic:
            'Describing a sequence by how each term comes from the one before it, and using that rule to find terms.',
          skills: ['alg1.sequences', 'int1.arithmetic-sequences', 'int1.geometric-sequences'],
        },
        {
          id: '5.3.1',
          title: 'Comparing Growth in Tables and Graphs',
          topic:
            'Comparing linear growth (adding the same amount) with exponential growth (multiplying by the same factor).',
          skills: ['math8.linear-nonlinear', 'alg2.choose-model', 'int1.exponential-from-table'],
        },
        {
          id: '5.3.2',
          title: 'Using Multipliers to Solve Problems',
          topic:
            'Turning percent increases and decreases into multipliers, such as 1.05 or 0.80, to solve growth and decay problems.',
          skills: ['int1.exponential-growth-decay', 'math7.percent-change', 'alg2.exponential-models'],
        },
        {
          id: '5.3.3',
          title: 'Comparing Sequences to Functions',
          topic:
            'Seeing sequences as functions whose inputs are term numbers, and comparing their rules and graphs with functions.',
          skills: ['int1.geometric-sequences', 'int1.arithmetic-sequences', 'alg1.sequences'],
        },
      ],
    },
    {
      n: 6,
      title: 'Systems of Equations',
      lessons: [
        {
          id: '6.1.1',
          title: 'Working with Multi-Variable Equations',
          topic: 'Solving an equation with several variables for one of them, such as rewriting a formula.',
          skills: ['int1.literal-equations', 'alg1.literal-equations'],
        },
        {
          id: '6.1.2',
          title: 'Summary of Solving Equations',
          topic:
            'Pulling together methods for solving linear equations, including ones with no solution or infinitely many.',
          skills: ['int1.multistep-equations', 'math8.number-of-solutions', 'int1.literal-equations'],
        },
        {
          id: '6.1.3',
          title: 'Solving Word Problems by Using Different Representations',
          topic:
            'Using tables, diagrams and guess-and-check to organize a word problem before writing an equation for it.',
          skills: ['math7.two-step-equations', 'int1.multistep-equations'],
        },
        {
          id: '6.1.4',
          title: 'Solving Word Problems by Writing Equations',
          topic: 'Defining a variable, writing an equation from a story and solving it to answer the question.',
          skills: ['int1.systems-word-problems', 'math7.two-step-equations', 'int1.multistep-equations'],
        },
        {
          id: '6.2.1',
          title: 'Solving Systems of Equations Using the Equal Values Method',
          topic: 'Solving two equations both written as y = … by setting the right sides equal to each other.',
          skills: ['int1.solve-systems', 'math8.solve-systems', 'alg1.solve-systems'],
        },
        {
          id: '6.2.2',
          title: 'Solving Systems of Equations Using Substitution',
          topic: 'Solving a system by replacing one variable with an equal expression from the other equation.',
          skills: ['int1.solve-systems', 'math8.solve-systems', 'alg1.solve-systems'],
        },
        {
          id: '6.2.3',
          title: 'Making Connections: Systems and Multiple Representations',
          topic:
            'Connecting the solution of a system to the crossing point on a graph and the matching row in a table.',
          skills: ['int1.solve-systems', 'int1.systems-word-problems', 'math8.systems-solutions'],
        },
        {
          id: '6.3.1',
          title: 'Solving Systems Using Elimination',
          topic: 'Adding or subtracting the two equations so one variable cancels out, then solving for the other.',
          skills: ['int1.solve-systems', 'alg1.solve-systems'],
        },
        {
          id: '6.3.2',
          title: 'More Elimination',
          topic:
            'Multiplying one or both equations first so that a variable will cancel when the equations are combined.',
          skills: ['int1.solve-systems', 'alg1.solve-systems', 'int1.systems-word-problems'],
        },
        {
          id: '6.3.3',
          title: 'Making Connections: Systems, Solutions, and Graphs',
          topic:
            'Recognizing systems with one solution, no solution (parallel lines) or infinitely many (the same line).',
          skills: ['math8.systems-solutions', 'int1.solve-systems'],
        },
        {
          id: '6.4.1',
          title: 'Choosing a Strategy for Solving a System',
          topic:
            'Picking the quickest method, equal values, substitution or elimination, for the system in front of you.',
          skills: ['int1.solve-systems', 'alg1.solve-systems', 'int1.systems-word-problems'],
        },
        {
          id: '6.4.2',
          title: 'Pulling It All Together',
          topic: 'Writing and solving systems for word problems and checking that the answer fits the story.',
          skills: ['int1.systems-word-problems', 'int1.solve-systems', 'math8.systems-solutions'],
        },
      ],
    },
    {
      n: 7,
      title: 'Congruence and Coordinate Geometry',
      lessons: [
        {
          id: '7.1.1',
          title: 'Defining Congruence',
          topic:
            'Two figures are congruent when rigid moves can carry one exactly onto the other, so matching parts are equal.',
          skills: ['geo.rigid-transformations', 'geo.preserved-measures'],
        },
        {
          id: '7.1.2',
          title: 'Conditions for Triangle Congruence',
          topic:
            'Finding which sets of three matching sides and angles, such as SSS, SAS and ASA, are enough to make triangles congruent.',
          skills: ['int1.congruence-criteria', 'geo.congruence-criteria'],
        },
        {
          id: '7.1.3',
          title: 'Creating a Flowchart',
          topic:
            'Organizing a chain of reasoning in a flowchart, where each fact leads to the next, to justify a conclusion.',
          skills: ['int1.congruence-criteria'],
        },
        {
          id: '7.1.4',
          title: 'Justifying Triangle Congruence Using Flowcharts',
          topic:
            'Using a flowchart to show which facts about two triangles prove them congruent and by which condition.',
          skills: ['int1.congruence-criteria', 'geo.congruence-criteria'],
        },
        {
          id: '7.1.5',
          title: 'More Conditions for Triangle Congruence',
          topic: 'Adding AAS and HL to the congruence conditions, and seeing why SSA and AAA are not enough.',
          skills: ['int1.congruence-criteria', 'geo.congruence-criteria'],
        },
        {
          id: '7.1.6',
          title: 'Congruence of Triangles Through Rigid Transformations',
          topic:
            'Finding a sequence of reflections, rotations and translations that maps one triangle onto a congruent one.',
          skills: ['geo.rigid-transformations', 'int1.transformations', 'int1.congruence-criteria'],
        },
        {
          id: '7.1.7',
          title: 'More Congruence Flowcharts',
          topic:
            'Building congruence flowcharts that use angle facts, such as vertical angles, along with given sides and angles.',
          skills: ['int1.congruence-criteria', 'geo.congruence-criteria', 'geo.angle-relationships'],
        },
        {
          id: '7.2.1',
          title: 'Studying Quadrilaterals on a Coordinate Grid',
          topic: 'Using slopes and side lengths on a grid to describe the properties of a quadrilateral.',
          skills: [
            'int1.classify-quadrilaterals',
            'geo.distance-midpoint',
            'geo.parallel-perpendicular',
            'math8.pythagorean-theorem',
          ],
        },
        {
          id: '7.2.2',
          title: 'Coordinate Geometry and Midpoints',
          topic: 'Finding the midpoint of a segment from its endpoints, and finding an endpoint from a midpoint.',
          skills: ['geo.distance-midpoint'],
        },
        {
          id: '7.2.3',
          title: 'Identifying Quadrilaterals on a Coordinate Grid',
          topic:
            'Proving a quadrilateral is a parallelogram, rectangle, rhombus or square from the slopes and lengths of its sides.',
          skills: ['int1.classify-quadrilaterals', 'geo.parallel-perpendicular', 'geo.distance-midpoint'],
        },
      ],
    },
    {
      n: 8,
      title: 'Exponential Functions',
      lessons: [
        {
          id: '8.1.1',
          title: 'Investigating y = bˣ',
          topic:
            'Graphing y = b to the x for different bases and seeing how b changes the shape, growth or decay of the curve.',
          skills: ['int1.exponential-growth-decay', 'alg2.exponential-rates'],
        },
        {
          id: '8.1.2',
          title: 'Multiple Representations of Exponential Functions',
          topic: 'Moving between the table, graph, equation y = abˣ and situation for an exponential function.',
          skills: ['int1.exponential-from-table', 'int1.exponential-growth-decay'],
        },
        {
          id: '8.1.3',
          title: 'More Applications of Exponential Functions',
          topic:
            'Modeling growth such as interest and populations with y = abˣ, using the multiplier for the growth rate.',
          skills: ['alg2.exponential-models', 'int1.exponential-growth-decay', 'alg1.exponential-growth-decay'],
        },
        {
          id: '8.1.4',
          title: 'Exponential Decay',
          topic: 'Modeling quantities that shrink by the same percent each step, such as depreciation or half-life.',
          skills: ['alg1.exponential-growth-decay', 'int1.exponential-growth-decay', 'alg2.exponential-rates'],
        },
        {
          id: '8.1.5',
          title: 'Graph → Equation',
          topic: 'Writing the equation y = abˣ of an exponential curve from points read off its graph.',
          skills: ['int1.exponential-from-table'],
        },
        {
          id: '8.1.6',
          title: 'Completing the Multiple Representations Web',
          topic:
            'Given any one of table, graph, equation or situation for an exponential function, producing the other three.',
          skills: ['int1.exponential-from-table', 'int1.exponential-growth-decay', 'alg2.exponential-rates'],
        },
        {
          id: '8.2.1',
          title: 'Curve Fitting',
          topic:
            'Choosing whether a linear or exponential model fits a set of data, and fitting the curve through data points.',
          skills: ['alg2.choose-model', 'int1.exponential-from-table', 'alg2.model-predict'],
        },
        {
          id: '8.2.2',
          title: 'Curved Best-Fit Models',
          topic: 'Using an exponential best-fit model for curved data to make predictions.',
          skills: ['alg2.model-predict', 'alg2.choose-model'],
        },
        {
          id: '8.2.3',
          title: 'Solving a System of Exponential Functions Graphically',
          topic: 'Finding when two exponential models are equal by locating where their graphs cross.',
          skills: ['int1.exponential-systems'],
        },
      ],
    },
    {
      n: 9,
      title: 'Inequalities',
      lessons: [
        {
          id: '9.1.1',
          title: 'Solving Linear, One-Variable Inequalities',
          topic:
            'Solving a linear inequality by finding its boundary point, testing a value and showing the answer on a number line.',
          skills: ['int1.inequalities', 'math7.two-step-inequalities'],
        },
        {
          id: '9.1.2',
          title: 'More Solving Inequalities',
          topic:
            'Solving harder and compound inequalities, and remembering to flip the sign when multiplying by a negative.',
          skills: ['int1.inequalities', 'alg1.compound-inequalities'],
        },
        {
          id: '9.1.3',
          title: 'Solving Absolute Value Equations and Inequalities',
          topic: 'Solving absolute value equations, which usually have two answers, and absolute value inequalities.',
          skills: ['int1.absolute-value-inequalities', 'alg1.absolute-value-equations'],
        },
        {
          id: '9.2.1',
          title: 'Graphing Two-Variable Inequalities',
          topic:
            'Graphing an inequality in x and y with a boundary line and shading the side whose points make it true.',
          skills: ['alg1.linear-inequalities'],
        },
        {
          id: '9.2.2',
          title: 'Graphing Linear and Nonlinear Inequalities',
          topic:
            'Graphing inequalities with straight or curved boundaries, using a dashed or solid edge and a test point.',
          skills: ['alg1.linear-inequalities'],
        },
        {
          id: '9.3.1',
          title: 'Systems of Inequalities',
          topic: 'Graphing two inequalities together and finding the region where their shadings overlap.',
          skills: ['alg1.linear-inequalities'],
        },
        {
          id: '9.3.2',
          title: 'More Systems of Inequalities',
          topic:
            'Graphing systems of several inequalities and checking whether given points lie in the solution region.',
          skills: ['alg1.linear-inequalities'],
        },
        {
          id: '9.3.3',
          title: 'Applying Inequalities to Solve Problems',
          topic: 'Writing inequalities for limits in a real situation, graphing them and choosing possible solutions.',
          skills: ['alg1.linear-inequalities', 'int1.inequalities'],
        },
      ],
    },
    {
      n: 10,
      title: 'Functions and Data',
      lessons: [
        {
          id: '10.1.1',
          title: 'Association in Two-Way Tables',
          topic:
            'Using counts and relative frequencies in a two-way table to decide whether two categories are associated.',
          skills: ['math8.two-way-tables', 'int2.conditional-probability'],
        },
        {
          id: '10.1.2',
          title: 'Investigating Data Representations',
          topic:
            'Displaying one-variable data with dot plots, histograms and box plots, and describing their shape and spread.',
          skills: ['int1.distribution-shape', 'int1.center-and-spread', 'g6.spread'],
        },
        {
          id: '10.1.3',
          title: 'Comparing Data',
          topic:
            'Comparing two data sets by their centers and spreads, and choosing measures that suit the shape and outliers.',
          skills: ['int1.center-and-spread', 'int1.distribution-shape', 'int1.standard-deviation', 'g6.spread'],
        },
        {
          id: '10.1.4',
          title: 'Standard Deviation',
          topic: 'Measuring spread with the standard deviation, a typical distance of the data values from the mean.',
          skills: ['int1.standard-deviation'],
        },
        {
          id: '10.2.1',
          title: 'Transforming Functions',
          topic: 'Shifting, stretching and reflecting graphs of functions by changing numbers in their equations.',
          skills: ['alg2.shifts-reflections', 'alg2.stretches', 'int2.transformations'],
        },
        {
          id: '10.2.2',
          title: 'Arithmetic Operations With Functions',
          topic:
            'Adding, subtracting and multiplying functions to build new ones, and explaining what the combination means.',
          skills: ['int1.combine-functions', 'int1.evaluate-functions'],
        },
        {
          id: '10.2.3',
          title: 'Proving Linear and Exponential Growth Patterns',
          topic:
            'Showing that linear functions add equal amounts and exponential functions multiply by equal factors over equal steps.',
          skills: ['math8.linear-nonlinear', 'alg2.choose-model', 'int1.exponential-from-table'],
        },
      ],
    },
    {
      n: 11,
      title: 'Constructions and Closure',
      lessons: [
        {
          id: '11.1.1',
          title: 'Introduction to Constructions',
          topic:
            'Using only a compass and a straightedge to copy lengths and build shapes such as an equilateral triangle.',
          skills: ['int1.constructions'],
        },
        {
          id: '11.1.2',
          title: 'Constructing Bisectors',
          topic:
            'Constructing the perpendicular bisector of a segment and the bisector of an angle with compass and straightedge.',
          skills: ['int1.constructions'],
        },
        {
          id: '11.1.3',
          title: 'More Explorations with Constructions',
          topic: 'Using compass-and-straightedge methods to copy angles, draw parallel lines and build other figures.',
          skills: ['int1.constructions'],
        },
        {
          id: '11.2.1',
          title: 'Solving Work and Mixture Problems',
          topic:
            'Writing equations or systems for problems about combining work rates or mixing amounts at different rates.',
          skills: ['int1.work-rate', 'int1.systems-word-problems', 'alg1.solve-systems'],
        },
        {
          id: '11.2.2',
          title: 'Solving Equations and Systems Graphically',
          topic:
            'Solving an equation like f(x) = g(x) by graphing both sides and reading where they cross, then refining with a table.',
          skills: ['int1.exponential-systems', 'int1.solve-systems'],
        },
        {
          id: '11.2.3',
          title: 'Using a Best-Fit Line to Make a Prediction',
          topic:
            'Describing two-variable data, fitting a line and using it to predict, while judging how reliable that is.',
          skills: ['int1.least-squares', 'int1.residuals', 'int1.scatter-association', 'int1.interpret-linear'],
        },
        {
          id: '11.2.4',
          title: 'Treasure Hunt',
          topic:
            'A course review that mixes linear and exponential functions, systems and inequalities from the whole year.',
          skills: ['int1.linear-equations', 'int1.exponential-from-table', 'int1.solve-systems', 'int1.inequalities'],
        },
        {
          id: '11.2.5',
          title: 'Using Coordinate Geometry and Constructions to Explore Shapes',
          topic:
            'Combining slopes, lengths, midpoints and constructions to investigate and justify properties of shapes.',
          skills: [
            'int1.classify-quadrilaterals',
            'geo.distance-midpoint',
            'geo.parallel-perpendicular',
            'int1.constructions',
          ],
        },
        {
          id: '11.2.6',
          title: 'Modeling with Exponential Functions and Linear Inequalities',
          topic:
            'Modeling real situations with exponential functions and with linear inequalities, and using the models to decide.',
          skills: ['alg2.exponential-models', 'int1.exponential-growth-decay', 'alg1.linear-inequalities'],
        },
      ],
    },
  ],
});
