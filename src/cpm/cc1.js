/* CPM Core Connections, Course 1, chapter by chapter. Titles are the book's table of contents; topics are our own
   one-line summaries; every lesson links to CPM's homework help for the real problems. See CPM.md.
   Where CPM's two lists disagree (the order of 2.3.3 and 2.3.4, and the wording of 7.2.2) we follow the CCSS
   correlation, whose lessons match the homework-help site; homework 2-86 in Lesson 2.3.4 points to that lesson's
   Distributive Property Math Notes. */
import { ACADEMY } from '../core/content.ts';

ACADEMY.cpmBook({
  id: 'cc1',
  title: 'Core Connections, Course 1',
  short: 'Course 1',
  band: 'Middle school',
  grade: 6,
  icon: 'CC1',
  hue: 165,
  homework: 'https://homework.cpm.org/category/CC/textbook/cc1',
  sources: [
    'https://web.archive.org/web/20230329095713/https://cpm.org/core-connections-table-of-contents/',
    'http://pdfs.cpm.org/standards/CCSS/CC1%20Text%20to%20CCSS%20Standards%20Grade%206.pdf',
    'https://homework.cpm.org/category/CC/textbook/cc1',
  ],
  chapters: [
    {
      n: 1,
      title: 'Introduction and Representation',
      lessons: [
        {
          id: '1.1.1',
          title: 'Visualizing Information',
          topic:
            'Organizing information in a picture or diagram so it is easier to understand and to share with your team.',
          skills: ['g6.venn-diagrams'],
        },
        {
          id: '1.1.2',
          title: 'Perimeter and Area Relationships',
          topic: 'Building shapes from square tiles and comparing their perimeters and areas.',
          skills: ['g4.area-perimeter', 'g3.perimeter', 'g3.area'],
        },
        {
          id: '1.1.3',
          title: 'Describing and Extending Patterns',
          topic: 'Describing how a pattern changes from one step to the next and using that to predict later steps.',
          skills: ['g5.numerical-patterns', 'g4.number-patterns'],
        },
        {
          id: '1.1.4',
          title: 'Representing Data',
          topic: 'Collecting data from your class and showing it in a graph so the results are easy to read.',
          skills: ['g3.graphs', 'g5.line-plots'],
        },
        {
          id: '1.1.5',
          title: 'Making Sense of a Logic Problem',
          topic: 'Using clues, diagrams and organized lists to reason your way through a logic puzzle.',
          skills: ['g6.logic-puzzles', 'g6.venn-diagrams'],
        },
        {
          id: '1.2.1',
          title: 'Multiple Representations',
          topic:
            'Describing the same collection, such as stacks of pennies, in words, in a picture and as a number expression like 8(12) + 7.',
          skills: ['g5.order-of-operations', 'g3.arrays'],
        },
        {
          id: '1.2.2',
          title: 'Representing Comparisons',
          topic: 'Comparing two amounts with diagrams and expressions, and showing which is greater with <, > or =.',
          skills: ['g5.order-of-operations'],
        },
        {
          id: '1.2.3',
          title: 'Characteristics of Numbers',
          topic:
            'Finding all the rectangular arrays a number can make, and noticing which numbers are prime and which are composite.',
          skills: ['g4.factors-primes', 'g3.arrays'],
        },
        {
          id: '1.2.4',
          title: 'Products, Factors, and Factor Pairs',
          topic:
            'Listing the factor pairs of a number and using a multiplication table to find a missing factor or product.',
          skills: ['g4.factors-primes', 'g6.gcf-lcm'],
        },
      ],
    },
    {
      n: 2,
      title: 'Arithmetic Strategies and Area',
      lessons: [
        {
          id: '2.1.1',
          title: 'Dot Plots and Bar Graphs',
          topic: 'Showing data in dot plots and bar graphs, and reading what each graph tells you.',
          skills: ['g3.graphs', 'g5.line-plots'],
        },
        {
          id: '2.1.2',
          title: 'Histograms and Stem-and-Leaf Plots',
          topic: 'Grouping data into equal intervals for a histogram, and listing every value in a stem-and-leaf plot.',
          skills: ['g6.histograms', 'g6.stem-and-leaf'],
        },
        {
          id: '2.2.1',
          title: 'Exploring Area',
          topic: 'Measuring area by counting how many square units cover a shape.',
          skills: ['g3.area'],
        },
        {
          id: '2.2.2',
          title: 'Square Units and Area of Rectangles',
          topic: 'Finding the area of a rectangle by multiplying its length by its width, in square units.',
          skills: ['g3.area', 'g4.area-perimeter'],
        },
        {
          id: '2.2.3',
          title: 'Area and Perimeter',
          topic: 'Telling area and perimeter apart, and finding both for rectangles and shapes made of rectangles.',
          skills: ['g4.area-perimeter', 'g3.perimeter', 'g6.area'],
        },
        {
          id: '2.3.1',
          title: 'Using Rectangles to Multiply',
          topic: 'Splitting a rectangle into smaller pieces to multiply larger numbers, then adding the pieces.',
          skills: ['g4.multiply-2-digit', 'g6.distributive-factor'],
        },
        {
          id: '2.3.2',
          title: 'Using Generic Rectangles',
          topic: 'Drawing a generic rectangle split by place value to multiply multi-digit numbers.',
          skills: ['g4.multiply-2-digit', 'g5.multiply-multi-digit'],
        },
        {
          id: '2.3.3',
          title: 'Generic Rectangles and the Greatest Common Factor',
          topic:
            'Working backward from the areas in a generic rectangle to find the greatest common factor of two numbers.',
          skills: ['g6.gcf-lcm', 'g6.distributive-factor'],
        },
        {
          id: '2.3.4',
          title: 'Distributive Property',
          topic: 'Writing a product as a sum of smaller products, such as 6(40 + 3) = 6 · 40 + 6 · 3, and back again.',
          skills: ['g6.distributive-factor', 'g3.mult-properties'],
        },
      ],
    },
    {
      n: 3,
      title: 'Portions and Integers',
      lessons: [
        {
          id: '3.1.1',
          title: 'Using the Multiplicative Identity',
          topic: 'Making equivalent fractions by multiplying by a fraction that equals one.',
          skills: ['g4.equivalent-fractions', 'g3.equivalent-fractions'],
        },
        {
          id: '3.1.2',
          title: 'Portions as Percents',
          topic: 'Describing part of a whole as a percent, which means a number out of 100.',
          skills: ['math7.convert-fdp', 'g6.percents'],
        },
        {
          id: '3.1.3',
          title: 'Connecting Percents with Decimals and Fractions',
          topic: 'Changing a portion between percent, decimal and fraction form.',
          skills: ['math7.convert-fdp', 'g4.decimal-fractions'],
        },
        {
          id: '3.1.4',
          title: 'Multiple Representations of a Portion',
          topic: 'Showing one portion as a fraction, a decimal, a percent, in words and as a picture.',
          skills: ['math7.convert-fdp', 'g4.decimal-fractions'],
        },
        {
          id: '3.1.5',
          title: 'Completing the Web',
          topic:
            'Filling in a representations web so that a portion appears as a fraction, decimal, percent, words and a diagram.',
          skills: ['math7.convert-fdp'],
        },
        {
          id: '3.1.6',
          title: 'Investigating Ratios',
          topic: 'Comparing two quantities with a ratio, written in words, with a colon or as a fraction.',
          skills: ['g6.ratio-language', 'g6.ratio-tables'],
        },
        {
          id: '3.2.1',
          title: 'Addition, Subtraction, and Opposites',
          topic: 'Moving right and left on a number line to add and subtract, and naming the opposite of a number.',
          skills: ['g6.number-line', 'math7.add-negatives'],
        },
        {
          id: '3.2.2',
          title: 'Locating Negative Numbers',
          topic: 'Placing negative numbers on a number line and putting numbers in order.',
          skills: ['g6.number-line'],
        },
        {
          id: '3.2.3',
          title: 'Absolute Value',
          topic: 'Finding the absolute value of a number as its distance from zero.',
          skills: ['g6.number-line', 'math7.abs-distance'],
        },
        {
          id: '3.2.4',
          title: 'Length on a Coordinate Graph',
          topic:
            'Plotting points in all four quadrants and finding the length of a horizontal or vertical segment between two points.',
          skills: ['g6.coordinate-plane', 'math7.abs-distance'],
        },
      ],
    },
    {
      n: 4,
      title: 'Variables and Ratios',
      lessons: [
        {
          id: '4.1.1',
          title: 'Introduction to Variables',
          topic: 'Using a letter to stand for an unknown length and writing an expression that uses it.',
          skills: ['g6.write-expressions', 'g6.evaluate-expressions'],
        },
        {
          id: '4.1.2',
          title: 'Writing Equivalent Expressions',
          topic:
            'Counting the tiles in a figure in different ways and showing that the different expressions are equal.',
          skills: ['g6.write-expressions', 'g5.order-of-operations'],
        },
        {
          id: '4.1.3',
          title: 'Using Variables to Generalize',
          topic:
            'Writing an expression with a variable that describes any figure in a growing pattern, and using it to find a figure.',
          skills: ['g6.write-expressions', 'g6.evaluate-expressions', 'g5.numerical-patterns'],
        },
        {
          id: '4.2.1',
          title: 'Enlarging Two-Dimensional Shapes',
          topic: 'Enlarging a shape on grid paper and comparing its new side lengths with the original ones.',
          skills: ['math7.scale-drawings', 'g6.ratio-tables'],
        },
        {
          id: '4.2.2',
          title: 'Enlarging and Reducing Figures',
          topic: 'Making figures bigger and smaller by multiplying every side by the same number.',
          skills: ['math7.scale-drawings', 'g6.ratio-tables'],
        },
        {
          id: '4.2.3',
          title: 'Enlargement and Reduction Ratios',
          topic:
            'Writing the ratio between matching sides of an enlarged or reduced figure and using it to find a missing side.',
          skills: ['math7.scale-drawings', 'g6.ratio-language', 'g6.ratio-tables'],
        },
        {
          id: '4.2.4',
          title: 'Ratios in Other Situations',
          topic: 'Using ratios to compare quantities in everyday situations and to find equivalent ratios.',
          skills: ['g6.ratio-language', 'g6.ratio-tables'],
        },
      ],
    },
    {
      n: 5,
      title: 'Multiplying Fractions and Area',
      lessons: [
        {
          id: '5.1.1',
          title: 'Representing Fraction Multiplication',
          topic: 'Using area models to show what it means to take a fraction of a number or of another fraction.',
          skills: ['g5.multiply-fractions', 'g5.fraction-area'],
        },
        {
          id: '5.1.2',
          title: 'Describing Parts of Parts',
          topic: 'Describing a part of a part, such as 2/3 of 3/4, with words and diagrams.',
          skills: ['g5.multiply-fractions'],
        },
        {
          id: '5.1.3',
          title: 'Calculating Parts of Parts',
          topic: 'Multiplying the numerators and the denominators to find a fraction of a fraction.',
          skills: ['g5.multiply-fractions', 'math7.mul-div-fractions'],
        },
        {
          id: '5.1.4',
          title: 'Multiplying Mixed Numbers',
          topic: 'Multiplying mixed numbers with an area model or by rewriting them as fractions greater than one.',
          skills: ['g6.multiply-mixed-numbers', 'g5.multiply-fractions'],
        },
        {
          id: '5.2.1',
          title: 'Making Sense of Decimal Multiplication',
          topic: 'Multiplying decimals and deciding where the decimal point goes by thinking of them as fractions.',
          skills: ['g5.multiply-divide-decimals', 'g6.decimals'],
        },
        {
          id: '5.2.2',
          title: 'Fraction Multiplication Number Sense',
          topic:
            'Predicting whether a product will be bigger or smaller than the number you started with, without multiplying.',
          skills: ['g5.multiply-fractions'],
        },
        {
          id: '5.3.1',
          title: 'Rearranging Areas',
          topic:
            'Cutting a shape apart and rearranging the pieces to find its area, since moving pieces does not change the area.',
          skills: ['g6.area'],
        },
        {
          id: '5.3.2',
          title: 'Area of a Parallelogram',
          topic: 'Finding the area of a parallelogram by turning it into a rectangle: base times height.',
          skills: ['g6.area'],
        },
        {
          id: '5.3.3',
          title: 'Area of a Triangle',
          topic: 'Finding the area of a triangle as half of a parallelogram: one half of base times height.',
          skills: ['g6.area'],
        },
        {
          id: '5.3.4',
          title: 'Area of a Trapezoid',
          topic: 'Finding the area of a trapezoid by rearranging it into shapes whose area you already know.',
          skills: ['g6.area'],
        },
      ],
    },
    {
      n: 6,
      title: 'Dividing and Building Expressions',
      lessons: [
        {
          id: '6.1.1',
          title: 'Dividing',
          topic:
            'Sharing things equally with diagrams, and writing answers that are not whole numbers as fractions or mixed numbers.',
          skills: ['g6.fraction-as-division', 'g6.fraction-word-problems'],
        },
        {
          id: '6.1.2',
          title: 'Fractions as Division Problems',
          topic:
            'Seeing a fraction as a division, and using diagrams to share or group amounts that include fractions.',
          skills: ['g6.fraction-as-division', 'g6.fraction-word-problems', 'g5.divide-unit-fractions'],
        },
        {
          id: '6.1.3',
          title: 'Problem Solving with Division',
          topic: 'Solving word problems that need division, including how many of a fraction fit into an amount.',
          skills: ['g6.fraction-word-problems', 'g6.divide-fractions'],
        },
        {
          id: '6.1.4',
          title: 'Solving Problems Involving Fraction Division',
          topic:
            'Dividing fractions and mixed numbers to solve word problems, and checking that the answer makes sense.',
          skills: ['g6.fraction-word-problems', 'g6.divide-fractions'],
        },
        {
          id: '6.2.1',
          title: 'Order of Operations',
          topic:
            'Simplifying expressions in the right order: parentheses, exponents, multiplying and dividing, then adding and subtracting.',
          skills: ['g6.evaluate-expressions', 'g5.order-of-operations'],
        },
        {
          id: '6.2.2',
          title: 'Area of a Rectangular Shape',
          topic: 'Naming the area of a shape made of algebra tiles with an expression such as 2x² + 2x.',
          skills: ['alg1.combine-like-terms', 'g6.write-expressions'],
        },
        {
          id: '6.2.3',
          title: 'Naming Perimeters of Algebra Tiles',
          topic:
            'Adding up the side lengths of an algebra-tile shape and simplifying the perimeter, for example to 4x + 4.',
          skills: ['math7.combine-like-terms', 'g6.write-expressions'],
        },
        {
          id: '6.2.4',
          title: 'Combining Like Terms',
          topic: 'Simplifying an expression by grouping like terms, such as all the x’s and all the plain numbers.',
          skills: ['math7.combine-like-terms', 'alg1.combine-like-terms', 'g6.write-expressions'],
        },
        {
          id: '6.2.5',
          title: 'Evaluating Algebraic Expressions',
          topic: 'Finding the value of an expression by putting a number in for the variable.',
          skills: ['g6.evaluate-expressions'],
        },
      ],
    },
    {
      n: 7,
      title: 'Rates and Operations',
      lessons: [
        {
          id: '7.1.1',
          title: 'Comparing Rates',
          topic:
            'Comparing situations such as speeds or prices by finding how much happens in the same amount of time or for the same cost.',
          skills: ['g6.unit-rates', 'math7.unit-rate'],
        },
        {
          id: '7.1.2',
          title: 'Comparing Rates with Tables and Graphs',
          topic: 'Using tables and graphs to compare two rates and to tell which one is faster or cheaper.',
          skills: ['g6.ratio-tables', 'g6.unit-rates'],
        },
        {
          id: '7.1.3',
          title: 'Unit Rates',
          topic: 'Finding a unit rate, how much for one, and using it to compare and to predict.',
          skills: ['g6.unit-rates', 'math7.unit-rate'],
        },
        {
          id: '7.2.1',
          title: 'Analyzing Strategies for Dividing Fractions',
          topic: 'Dividing fractions with diagrams by asking how many groups of one amount fit into another.',
          skills: ['g6.divide-fractions', 'g6.fraction-word-problems'],
        },
        {
          id: '7.2.2',
          title: 'Another Strategy for Dividing Fractions',
          topic: 'Dividing fractions by first giving them a common denominator, then dividing the numerators.',
          skills: ['g6.divide-fractions', 'math7.mul-div-fractions'],
        },
        {
          id: '7.2.3',
          title: 'Division with Fractions and Decimals',
          topic: 'Dividing with decimals and fractions, and choosing whether to work with decimals or fractions.',
          skills: ['g6.divide-fractions', 'g5.multiply-divide-decimals', 'g6.decimals'],
        },
        {
          id: '7.2.4',
          title: 'Fraction Division as Ratios',
          topic: 'Writing a fraction division as a ratio and simplifying it by multiplying by the reciprocal.',
          skills: ['g6.divide-fractions', 'math7.mul-div-fractions'],
        },
        {
          id: '7.3.1',
          title: 'Inverse Operations',
          topic: 'Using inverse operations to undo each step and work backward to an unknown number.',
          skills: ['g6.one-step-equations'],
        },
        {
          id: '7.3.2',
          title: 'Distributive Property',
          topic: 'Using algebra tiles to rewrite an expression like 3(x + 2) as 3x + 6, and back again.',
          skills: ['g6.write-expressions', 'math7.distribute', 'g6.distributive-factor'],
        },
        {
          id: '7.3.3',
          title: 'Distributive Property and Expressions Vocabulary',
          topic:
            'Naming the parts of an expression, such as terms, coefficients, factors and constants, and using the distributive property.',
          skills: ['g6.write-expressions', 'math7.distribute', 'g6.distributive-factor'],
        },
        {
          id: '7.3.4',
          title: 'Writing Algebraic Equations and Inequalities',
          topic: 'Writing an equation or inequality for a word problem and testing whether a value makes it true.',
          skills: ['g6.inequalities', 'g6.one-step-equations', 'g6.write-expressions'],
        },
      ],
    },
    {
      n: 8,
      title: 'Statistics and Multiplication Equations',
      lessons: [
        {
          id: '8.1.1',
          title: 'Measures of Central Tendency',
          topic: 'Finding the mean, median and mode of a data set to describe its center.',
          skills: ['g6.mean-median', 'math7.mean-median'],
        },
        {
          id: '8.1.2',
          title: 'Choosing Mean or Median',
          topic:
            'Deciding whether the mean or the median better describes a data set, especially when it has outliers.',
          skills: ['g6.mean-median', 'math7.mean-median'],
        },
        {
          id: '8.1.3',
          title: 'Shape and Spread',
          topic:
            'Describing the shape of a data display and how spread out the data are, including the mean absolute deviation.',
          skills: ['g6.spread', 'math7.mean-median'],
        },
        {
          id: '8.1.4',
          title: 'Box Plots and Interquartile Range',
          topic: 'Making a box plot from quartiles and using the interquartile range to measure spread.',
          skills: ['g6.spread', 'int1.center-and-spread'],
        },
        {
          id: '8.1.5',
          title: 'Comparing and Choosing Representations',
          topic:
            'Choosing which display, such as a stem-and-leaf plot, histogram or box plot, best shows a data set and what it can tell you.',
          skills: ['g6.stem-and-leaf', 'g6.histograms', 'g6.spread', 'g6.mean-median'],
        },
        {
          id: '8.2.1',
          title: 'Statistical Questions',
          topic: 'Telling statistical questions, which expect answers that vary, from questions with a single answer.',
          skills: ['g6.statistical-questions'],
        },
        {
          id: '8.3.1',
          title: 'Writing Multiplication Equations',
          topic: 'Writing an equation like 5f = 15 for a situation and solving it with the inverse operation.',
          skills: ['g6.one-step-equations'],
        },
        {
          id: '8.3.2',
          title: 'Distance, Rate, and Time',
          topic: 'Using distance = rate × time to find a missing distance, speed or time.',
          skills: ['math7.unit-rate', 'g6.unit-rates'],
        },
        {
          id: '8.3.3',
          title: 'Unit Conversion',
          topic: 'Converting between units of measure by using ratios.',
          skills: ['g5.unit-conversion', 'g4.unit-conversion'],
        },
      ],
    },
    {
      n: 9,
      title: 'Volume and Percents',
      lessons: [
        {
          id: '9.1.1',
          title: 'Volume of a Rectangular Prism',
          topic: 'Finding the volume of a box by counting cubes in layers and by multiplying length, width and height.',
          skills: ['g5.volume-prisms', 'g6.volume-surface-area'],
        },
        {
          id: '9.1.2',
          title: 'Nets and Surface Area',
          topic: 'Unfolding a solid into a net and adding the areas of its faces to find the surface area.',
          skills: ['g6.volume-surface-area'],
        },
        {
          id: '9.2.1',
          title: 'Multiplicative Growth and Percents',
          topic:
            'Writing portions as percents to compare them, and multiplying to make an amount grow or shrink by a percent.',
          skills: ['g6.percents', 'math7.convert-fdp', 'math7.percent-change'],
        },
        {
          id: '9.2.2',
          title: 'Composition and Decomposition of Percents',
          topic: 'Breaking a whole into percent parts, and finding the whole when you know one part and its percent.',
          skills: ['g6.percents', 'math7.percent-of'],
        },
        {
          id: '9.2.3',
          title: 'Percent Discounts',
          topic: 'Finding the sale price after a percent discount, and the percent off when you know both prices.',
          skills: ['math7.percent-change', 'g6.percents', 'math7.percent-of'],
        },
        {
          id: '9.2.4',
          title: 'Simple Interest and Tips',
          topic: 'Finding a tip and simple interest as a percent of an amount, and the total you pay or earn.',
          skills: ['math7.simple-interest', 'math7.percent-of', 'math7.percent-change', 'g6.percents'],
        },
      ],
    },
  ],
});
