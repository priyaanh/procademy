/* CPM Core Connections, Course 2, chapter by chapter. Titles are the book's table of contents; topics are our own
   one-line summaries; every lesson links to CPM's homework help for the real problems. See CPM.md. */
import { ACADEMY } from '../core/content.ts';

ACADEMY.cpmBook({
  id: 'cc2',
  title: 'Core Connections, Course 2',
  short: 'Course 2',
  band: 'Middle school',
  grade: 7,
  icon: 'CC2',
  hue: 215,
  homework: 'https://homework.cpm.org/category/CC/textbook/cc2',
  sources: [
    'http://pdfs.cpm.org/standards/CCSS/CC2%20Text%20to%20CCSS%20Standards%20Grade%207.pdf',
    'https://mathleaks.com/study/core-connections-course-2',
    'https://mathleaks.com/study/core-connections-course-2/1-section-1-2',
    'https://wcr.centerusd.org/documents/Parents/Parent-Info--Links/CC2_PG.pdf',
    'https://cpm.org/wp-content/uploads/2026/08/CC2_GSS_by_Chapter.pdf',
    'https://homework.cpm.org/category/CC/textbook/cc2',
  ],
  chapters: [
    {
      n: 1,
      title: 'Introduction and Probability',
      lessons: [
        {
          id: '1.1.1',
          title: 'Finding Shared and Unique Characteristics',
          topic:
            'Sorting people or objects in a Venn diagram to show which traits they share and which belong to only one of them.',
          skills: ['math7.venn-diagrams'],
        },
        {
          id: '1.1.2',
          title: 'Analyzing a Game',
          topic:
            'Playing a game of chance and deciding whether it is fair by thinking about how likely each outcome is.',
          skills: ['math7.simple-probability'],
        },
        {
          id: '1.1.3',
          title: 'Finding Unknowns',
          topic:
            'Working with a team to figure out unknown values in a puzzle by using the clues and checking each guess.',
          skills: ['math7.five-d-problems', 'g6.logic-puzzles'],
        },
        {
          id: '1.1.4',
          title: 'Investigating a Proportional Relationship',
          topic:
            'Collecting data in an experiment and looking at how two quantities change together in a table and a graph.',
          skills: ['math7.proportional-table', 'g6.ratio-tables'],
        },
        {
          id: '1.1.5',
          title: 'Investigating Number Patterns',
          topic:
            'Finding and describing patterns in lists of numbers, then using the pattern to predict numbers further along.',
          skills: ['g5.numerical-patterns', 'g4.number-patterns'],
        },
        {
          id: '1.2.1',
          title: 'Introduction to Probability',
          topic:
            'Describing how likely an event is and writing its probability as favorable outcomes over all possible outcomes.',
          skills: ['math7.simple-probability'],
        },
        {
          id: '1.2.2',
          title: 'Investigating Probability',
          topic:
            'Comparing experimental probability from trials you run with the theoretical probability you calculate.',
          skills: ['math7.experimental-probability', 'math7.simple-probability'],
        },
        {
          id: '1.2.3',
          title: 'Modifying the Sample Space',
          topic:
            'Listing a sample space and changing what is in it, such as adding marbles to a bag, to make a probability bigger or smaller.',
          skills: ['math7.simple-probability'],
        },
        {
          id: '1.2.4',
          title: 'Expressing Fractions as Percents',
          topic: 'Rewriting probabilities and other fractions as percents so that chances are easy to compare.',
          skills: ['math7.convert-fdp', 'g6.percents'],
        },
        {
          id: '1.2.5',
          title: 'Rewriting Fractions',
          topic:
            'Writing equivalent fractions with a common denominator so that two fractions can be compared or combined.',
          skills: ['g4.equivalent-fractions', 'g4.compare-fractions'],
        },
        {
          id: '1.2.6',
          title: 'Fraction Addition',
          topic: 'Adding fractions with different denominators by first rewriting them over a common denominator.',
          skills: ['g5.add-sub-fractions', 'math7.add-sub-fractions'],
        },
        {
          id: '1.2.7',
          title: 'Compound Probability',
          topic:
            'Finding the chance that one event or another happens by adding the probabilities of outcomes that do not overlap.',
          skills: ['math7.or-probability', 'math7.add-sub-fractions', 'math7.simple-probability'],
        },
        {
          id: '1.2.8',
          title: 'Subtracting Probabilities',
          topic:
            'Finding the chance that an event does not happen by subtracting its probability from 1, and subtracting fractions.',
          skills: [
            'math7.simple-probability',
            'math7.or-probability',
            'math7.add-sub-fractions',
            'g5.add-sub-fractions',
          ],
        },
      ],
    },
    {
      n: 2,
      title: 'Fractions and Integer Addition',
      lessons: [
        {
          id: '2.1.1',
          title: 'Fraction-to-Decimal Conversions',
          topic: 'Turning fractions into decimals by dividing, and noticing which decimals stop and which repeat.',
          skills: ['math7.convert-fdp', 'math7.repeating-decimals', 'g4.decimal-fractions'],
        },
        {
          id: '2.1.2',
          title: 'Rewriting Decimals as Fractions',
          topic:
            'Writing terminating and repeating decimals as fractions, and moving between fraction, decimal and percent forms.',
          skills: ['math7.repeating-decimals', 'math7.convert-fdp'],
        },
        {
          id: '2.2.1',
          title: 'Composing Integers',
          topic: 'Building the same integer in different ways with positive and negative tiles, using zero pairs.',
          skills: ['math7.add-negatives', 'g6.number-line'],
        },
        {
          id: '2.2.2',
          title: 'Adding Integers and Rational Numbers',
          topic:
            'Adding positive and negative numbers with tiles and number lines, and seeing how opposites cancel to zero.',
          skills: ['math7.add-negatives', 'math7.add-sub-rationals', 'math7.abs-distance'],
        },
        {
          id: '2.2.3',
          title: 'More Addition of Integers and Rational Numbers',
          topic:
            'Adding signed integers, fractions and decimals without tiles, using what the models showed about the sign.',
          skills: ['math7.add-sub-rationals', 'math7.add-negatives', 'math7.add-sub-fractions'],
        },
        {
          id: '2.2.4',
          title: 'Multiplication as Repeated Addition',
          topic: 'Seeing multiplication as adding groups, including groups of negative tiles, to multiply integers.',
          skills: ['math7.mul-div-negatives'],
        },
        {
          id: '2.2.5',
          title: 'Multiplication of Portions',
          topic:
            'Using area models to find a fraction of a fraction, and multiplying the numerators and the denominators.',
          skills: ['g5.multiply-fractions', 'math7.mul-div-fractions', 'g5.fraction-area'],
        },
        {
          id: '2.2.6',
          title: 'Multiplying Mixed Numbers',
          topic:
            'Multiplying mixed numbers with an area model or by first rewriting them as fractions greater than one.',
          skills: ['g5.multiply-fractions', 'math7.mul-div-fractions'],
        },
        {
          id: '2.3.1',
          title: 'Choosing a Scale and Graphing Data',
          topic:
            'Choosing a sensible scale for each axis so that a set of data fits on a graph, and plotting the points.',
          skills: ['math7.axis-scales', 'g6.coordinate-plane'],
        },
        {
          id: '2.3.2',
          title: 'More Graph Scaling',
          topic: 'Scaling axes with fractions, decimals or negative values and plotting points in all four quadrants.',
          skills: ['math7.axis-scales', 'g6.coordinate-plane', 'g5.coordinate-plane'],
        },
      ],
    },
    {
      n: 3,
      title: 'Arithmetic Properties',
      lessons: [
        {
          id: '3.1.1',
          title: 'Grouping Expressions',
          topic:
            'Splitting an expression into terms and simplifying each one, so that the order of operations is clear.',
          skills: ['g5.order-of-operations', 'g6.evaluate-expressions'],
        },
        {
          id: '3.1.2',
          title: 'Identifying Terms in Expressions',
          topic:
            'Circling the terms of an expression and evaluating it in the right order, with parentheses, exponents and negatives.',
          skills: ['g6.evaluate-expressions', 'math7.order-ops-negatives', 'g5.order-of-operations'],
        },
        {
          id: '3.2.1',
          title: 'Subtraction of Integers',
          topic:
            'Subtracting integers with tiles by taking tiles away, adding zero pairs when there are not enough to remove.',
          skills: ['math7.sub-negatives'],
        },
        {
          id: '3.2.2',
          title: 'Connecting Addition and Subtraction',
          topic: 'Seeing that subtracting a number gives the same result as adding its opposite.',
          skills: ['math7.sub-negatives', 'math7.add-negatives', 'math7.add-sub-rationals'],
        },
        {
          id: '3.2.3',
          title: 'Multiplication as Repeated Subtraction',
          topic:
            'Multiplying by a negative as taking away groups, which shows why a negative times a negative is positive.',
          skills: ['math7.mul-div-negatives'],
        },
        {
          id: '3.2.4',
          title: 'Multiplication with Decimals',
          topic:
            'Multiplying decimals and placing the decimal point, and using decimal multiplication to find a percent of a number.',
          skills: ['g6.decimals', 'g5.multiply-divide-decimals', 'math7.percent-of'],
        },
        {
          id: '3.2.5',
          title: 'Addition, Subtraction, Multiplication, and Division of Integers',
          topic:
            'Using the sign rules to add, subtract, multiply and divide integers, including in longer expressions.',
          skills: [
            'math7.mul-div-negatives',
            'math7.order-ops-negatives',
            'math7.sub-negatives',
            'math7.add-negatives',
          ],
        },
        {
          id: '3.3.1',
          title: 'Division with Rational Numbers',
          topic:
            'Dividing fractions and signed numbers, by finding how many groups fit or by multiplying by the reciprocal.',
          skills: ['math7.mul-div-fractions', 'g6.divide-fractions', 'math7.mul-div-negatives'],
        },
        {
          id: '3.3.2',
          title: 'Division with Decimals',
          topic:
            'Dividing decimals by rewriting the problem with a whole-number divisor, and dividing signed decimals.',
          skills: ['g6.decimals', 'g5.multiply-divide-decimals'],
        },
        {
          id: '3.3.3',
          title: 'Arithmetic Properties',
          topic:
            'Using the commutative, associative, identity and distributive properties to rewrite and simplify calculations.',
          skills: ['math7.number-properties', 'g6.distributive-factor'],
        },
      ],
    },
    {
      n: 4,
      title: 'Proportions and Expressions',
      lessons: [
        {
          id: '4.1.1',
          title: 'Similar Figures',
          topic:
            'Enlarging and shrinking figures by a scale factor, and finding the scale factor between two similar shapes.',
          skills: ['math7.scale-drawings', 'geo.similar-triangles'],
        },
        {
          id: '4.1.2',
          title: 'Scale Drawings',
          topic: 'Using the scale of a drawing or map to find real lengths, and to draw an object at a smaller scale.',
          skills: ['math7.scale-drawings'],
        },
        {
          id: '4.2.1',
          title: 'Recognizing Proportional Relationships',
          topic: 'Deciding whether two quantities are proportional by checking that their ratio stays the same.',
          skills: ['math7.proportional-table', 'g6.ratio-tables'],
        },
        {
          id: '4.2.2',
          title: 'Proportional Relationships with Tables and Graphs',
          topic: 'Spotting a proportional relationship from a table or a straight-line graph through the origin.',
          skills: ['math7.proportional-table', 'math7.constant-k'],
        },
        {
          id: '4.2.3',
          title: 'Unit Rate and Proportional Equations',
          topic: 'Finding the unit rate of a proportional relationship and writing it as an equation y = kx.',
          skills: ['math7.unit-rate', 'math7.constant-k', 'g6.unit-rates'],
        },
        {
          id: '4.2.4',
          title: 'Connecting Representations of Proportional Relationships',
          topic:
            'Linking a proportional situation’s words, table, graph and equation, and reading the unit rate in each.',
          skills: ['math7.constant-k', 'math7.proportional-table', 'math7.unit-rate'],
        },
        {
          id: '4.3.1',
          title: 'Combining Like Terms',
          topic:
            'Using algebra tiles to find perimeters and write expressions, then combining like terms to simplify them.',
          skills: ['math7.combine-like-terms', 'alg1.combine-like-terms'],
        },
        {
          id: '4.3.2',
          title: 'Distributive Property',
          topic: 'Writing an expression in two ways, as a product and as a sum, using the distributive property.',
          skills: ['math7.distribute', 'g6.distributive-factor'],
        },
        {
          id: '4.3.3',
          title: 'Simplifying with Zero',
          topic: 'Simplifying expressions that have negative terms by removing zero pairs and combining like terms.',
          skills: ['math7.combine-like-terms', 'math7.distribute'],
        },
      ],
    },
    {
      n: 5,
      title: 'Probability and Solving Word Problems',
      lessons: [
        {
          id: '5.1.1',
          title: 'Part-Whole Relationships',
          topic: 'Using diagrams and ratios to show how a part compares with the whole, and writing that as a percent.',
          skills: ['g6.percents', 'g6.ratio-language', 'math7.percent-of'],
        },
        {
          id: '5.1.2',
          title: 'Finding and Using Percentages',
          topic: 'Solving percent problems with a diagram or proportion: finding the part, the whole or the percent.',
          skills: ['g6.percents', 'math7.percent-of'],
        },
        {
          id: '5.2.1',
          title: 'Probability Games',
          topic:
            'Playing probability games and judging whether each is fair by comparing every player’s chance of winning.',
          skills: ['math7.simple-probability'],
        },
        {
          id: '5.2.2',
          title: 'Computer Simulations of Probability',
          topic:
            'Running simulations to collect many trials, and comparing the experimental results with the theoretical chance.',
          skills: ['math7.experimental-probability', 'math7.simple-probability'],
        },
        {
          id: '5.2.3',
          title: 'Compound Independent Events',
          topic: 'Finding the probability that two independent events both happen, such as a coin flip and a spin.',
          skills: ['math7.compound-probability'],
        },
        {
          id: '5.2.4',
          title: 'Probability Tables',
          topic:
            'Organizing every outcome of two events in a table to find the sample space and the probability of a combination.',
          skills: ['math7.compound-probability'],
        },
        {
          id: '5.2.5',
          title: 'Probability Trees',
          topic:
            'Drawing a tree diagram to list all outcomes of events that happen one after another, and finding their chances.',
          skills: ['math7.compound-probability'],
        },
        {
          id: '5.2.6',
          title: 'Compound Events',
          topic:
            'Choosing a list, table or tree to find the probability of compound events, including ones with three stages.',
          skills: ['math7.compound-probability'],
        },
        {
          id: '5.3.1',
          title: 'Describing Relationships Between Quantities',
          topic:
            'Describing how quantities in a word problem relate, such as “five more than twice as many”, and writing them as expressions.',
          skills: ['g6.write-expressions'],
        },
        {
          id: '5.3.2',
          title: 'Solving a Word Problem',
          topic:
            'Using the 5-D Process (Describe, Define, Do, Decide, Declare) and a table of trials to solve a word problem.',
          skills: ['math7.five-d-problems', 'math7.two-step-equations'],
        },
        {
          id: '5.3.3',
          title: 'Strategies for Using the 5-D Process',
          topic:
            'Making the 5-D table work better: choosing good trial values and columns, and using each result to adjust the next.',
          skills: ['math7.five-d-problems', 'math7.two-step-equations'],
        },
        {
          id: '5.3.4',
          title: 'Using Variables to Represent Quantities in Word Problems',
          topic:
            'Letting a variable stand for the unknown in a 5-D table, and writing an equation from the pattern in the columns.',
          skills: [
            'math7.five-d-problems',
            'g6.write-expressions',
            'math7.two-step-equations',
            'math7.combine-like-terms',
          ],
        },
        {
          id: '5.3.5',
          title: 'More Word Problem Solving',
          topic:
            'Writing and solving equations for word problems with several related unknowns, then checking the answer.',
          skills: [
            'math7.five-d-problems',
            'math7.two-step-equations',
            'math7.combine-like-terms',
            'g6.write-expressions',
          ],
        },
      ],
    },
    {
      n: 6,
      title: 'Solving Inequalities and Equations',
      lessons: [
        {
          id: '6.1.1',
          title: 'Comparing Expressions',
          topic:
            'Comparing two expressions with algebra tiles and “legal moves”, removing zeros and matching tiles to see which is greater.',
          skills: ['math7.compare-expressions', 'math7.combine-like-terms'],
        },
        {
          id: '6.1.2',
          title: 'Comparing Quantities with Variables',
          topic:
            'Seeing that which expression is greater can depend on the value of x, and finding the value where both are equal.',
          skills: [
            'math7.compare-expressions',
            'math7.combine-like-terms',
            'g6.evaluate-expressions',
            'g6.inequalities',
          ],
        },
        {
          id: '6.1.3',
          title: 'One Variable Inequalities',
          topic:
            'Writing inequalities, testing values to see if they make one true, and graphing the solutions on a number line.',
          skills: ['g6.inequalities'],
        },
        {
          id: '6.1.4',
          title: 'Solving One Variable Inequalities',
          topic:
            'Solving an inequality by finding its boundary point, then testing a value to decide which side to shade.',
          skills: ['math7.two-step-inequalities', 'g6.inequalities'],
        },
        {
          id: '6.2.1',
          title: 'Solving Equations',
          topic:
            'Solving equations on an equation mat with legal moves until the variable is alone, even with x on both sides.',
          skills: ['math8.variables-both-sides', 'math7.two-step-equations', 'g6.one-step-equations'],
        },
        {
          id: '6.2.2',
          title: 'Checking Solutions and the Distributive Property',
          topic:
            'Solving equations that have parentheses, and checking a solution by substituting it back into the equation.',
          skills: ['math8.distributive-equations', 'math7.two-step-equations', 'math8.variables-both-sides'],
        },
        {
          id: '6.2.3',
          title: 'Solving Equations and Recording Work',
          topic: 'Solving equations without tiles and writing down each step so that someone else can follow the work.',
          skills: ['math8.variables-both-sides', 'math8.distributive-equations', 'math7.two-step-equations'],
        },
        {
          id: '6.2.4',
          title: 'Using a Table to Write Equations from Word Problems',
          topic: 'Turning a 5-D table into an equation, then solving that equation to answer the word problem.',
          skills: [
            'math7.five-d-problems',
            'math7.two-step-equations',
            'g6.write-expressions',
            'math8.variables-both-sides',
          ],
        },
        {
          id: '6.2.5',
          title: 'Writing and Solving Equations',
          topic:
            'Writing an equation straight from the words of a problem, solving it and stating the answer in context.',
          skills: ['math7.two-step-equations', 'math8.variables-both-sides', 'math8.distributive-equations'],
        },
        {
          id: '6.2.6',
          title: 'Cases With Infinite or No Solutions',
          topic:
            'Recognizing equations that are true for every value of x, or for none, when solving ends in a true or false statement.',
          skills: ['math8.number-of-solutions', 'alg1.multi-step-equations'],
        },
        {
          id: '6.2.7',
          title: 'Choosing a Solving Strategy',
          topic:
            'Picking an efficient way to solve each equation, whether that is undoing steps, distributing or moving terms.',
          skills: [
            'math8.variables-both-sides',
            'math8.distributive-equations',
            'math7.two-step-equations',
            'math8.number-of-solutions',
          ],
        },
      ],
    },
    {
      n: 7,
      title: 'Proportions and Percents',
      lessons: [
        {
          id: '7.1.1',
          title: 'Distance, Rate, and Time',
          topic: 'Using distance = rate × time to find any one of the three, and comparing speeds as unit rates.',
          skills: ['math7.unit-rate', 'g6.unit-rates'],
        },
        {
          id: '7.1.2',
          title: 'Scaling Quantities',
          topic:
            'Multiplying by a scale factor to enlarge or shrink a quantity, and dividing by it to get back to the original.',
          skills: ['math7.percent-of', 'math7.percent-change', 'math7.scale-drawings'],
        },
        {
          id: '7.1.3',
          title: 'Solving Problems Involving Percents',
          topic:
            'Solving percent problems by scaling, for example multiplying by 0.85 to find what is left after taking 15% off.',
          skills: ['math7.percent-of', 'g6.percents', 'math7.percent-change'],
        },
        {
          id: '7.1.4',
          title: 'Equations with Fraction and Decimal Coefficients',
          topic:
            'Solving equations such as (2/3)x = 12 or 0.4x = 6 by dividing by the coefficient or multiplying by its reciprocal.',
          skills: ['g6.one-step-equations', 'math7.two-step-equations', 'math7.fraction-busters'],
        },
        {
          id: '7.1.5',
          title: 'Creating Integer Coefficients',
          topic:
            'Using Fraction Busters: multiplying every term by a common denominator so that an equation has no fractions.',
          skills: ['math7.fraction-busters', 'math7.two-step-equations'],
        },
        {
          id: '7.1.6',
          title: 'Creating Integer Coefficients Efficiently',
          topic:
            'Clearing fractions or decimals from an equation with the smallest useful multiplier, then solving as usual.',
          skills: ['math7.fraction-busters', 'math7.two-step-equations', 'math8.variables-both-sides'],
        },
        {
          id: '7.1.7',
          title: 'Percent Increase and Decrease',
          topic: 'Finding the percent by which a quantity grew or shrank, and the new amount after a percent change.',
          skills: ['math7.percent-change'],
        },
        {
          id: '7.1.8',
          title: 'Simple Interest',
          topic:
            'Working out simple interest on a loan or savings account from the principal, the interest rate and the time.',
          skills: ['math7.simple-interest', 'math7.percent-of'],
        },
        {
          id: '7.2.1',
          title: 'Finding Missing Information in Proportional Relationships',
          topic:
            'Finding a missing value in a proportional situation with a ratio table, a unit rate or a scale factor.',
          skills: ['g6.ratio-tables', 'math7.unit-rate', 'math7.constant-k', 'g6.unit-rates'],
        },
        {
          id: '7.2.2',
          title: 'Solving Proportions',
          topic: 'Writing a proportion for a situation and solving it for the missing value.',
          skills: ['g6.ratio-tables', 'g6.unit-rates'],
        },
      ],
    },
    {
      n: 8,
      title: 'Statistics and Angle Relationships',
      lessons: [
        {
          id: '8.1.1',
          title: 'Measurement Precision',
          topic:
            'Comparing sets of repeated measurements to judge which method is more precise, by how spread out each set is.',
          skills: ['math7.compare-mad', 'g6.spread', 'math7.mean-median'],
        },
        {
          id: '8.1.2',
          title: 'Comparing Distributions',
          topic: 'Comparing two data sets with dot plots and box plots, using their centers and their spread.',
          skills: ['math7.compare-mad', 'g6.spread', 'math7.mean-median', 'g6.mean-median'],
        },
        {
          id: '8.2.1',
          title: 'Representative Samples',
          topic: 'Deciding whether a sample represents its population, and why choosing it at random helps avoid bias.',
          skills: ['math7.representative-samples'],
        },
        {
          id: '8.2.2',
          title: 'Inference From Random Samples',
          topic: 'Using random samples to estimate facts about a whole population and to compare two populations.',
          skills: ['math7.population-estimate', 'math7.compare-mad', 'math7.mean-median', 'g6.spread'],
        },
        {
          id: '8.3.1',
          title: 'Introduction to Angles',
          topic: 'Measuring angles and naming them as acute, right, obtuse or straight.',
          skills: ['g4.angles'],
        },
        {
          id: '8.3.2',
          title: 'Classifying Angles',
          topic: 'Using complementary, supplementary, vertical and adjacent angles to find unknown angle measures.',
          skills: ['math7.angle-pairs', 'geo.angle-relationships'],
        },
        {
          id: '8.3.3',
          title: 'Constructing Shapes',
          topic:
            'Building triangles and quadrilaterals that meet given conditions, and naming quadrilaterals by their properties.',
          skills: ['g5.classify-shapes', 'g4.lines-shapes', 'math7.triangle-inequality'],
        },
        {
          id: '8.3.4',
          title: 'Building Triangles',
          topic:
            'Testing which three side lengths can form a triangle, and when the given conditions make just one triangle.',
          skills: ['math7.triangle-inequality'],
        },
      ],
    },
    {
      n: 9,
      title: 'Circles and Volume',
      lessons: [
        {
          id: '9.1.1',
          title: 'Circumference, Diameter, and Pi',
          topic:
            'Discovering that every circle’s circumference is about 3.14 times its diameter, and using π to find circumference.',
          skills: ['math7.circles'],
        },
        {
          id: '9.1.2',
          title: 'Area of Circles',
          topic: 'Finding the area of a circle with A = πr², and telling area and circumference apart.',
          skills: ['math7.circles'],
        },
        {
          id: '9.1.3',
          title: 'Area of Composite Shapes',
          topic:
            'Finding the area of a shape made of rectangles, triangles and parts of circles by adding or subtracting pieces.',
          skills: ['g6.area', 'math7.circles'],
        },
        {
          id: '9.2.1',
          title: 'Surface Area and Volume',
          topic: 'Finding the surface area of a prism from its net, and telling surface area and volume apart.',
          skills: ['g6.volume-surface-area', 'geo.surface-area', 'g5.volume-prisms'],
        },
        {
          id: '9.2.2',
          title: 'Cross Sections',
          topic: 'Picturing the flat shapes you get when you slice a prism or pyramid in different directions.',
          skills: ['math7.cross-sections', 'int3.cross-sections'],
        },
        {
          id: '9.2.3',
          title: 'Volume of a Prism',
          topic: 'Finding the volume of a rectangular prism as the area of its base times its height.',
          skills: ['g5.volume-prisms', 'g6.volume-surface-area'],
        },
        {
          id: '9.2.4',
          title: 'Volume of Non-Rectangular Prisms',
          topic:
            'Finding the volume of any prism, such as a triangular one, by multiplying the area of its base by its height.',
          skills: ['geo.volume', 'g6.area'],
        },
      ],
    },
  ],
});
