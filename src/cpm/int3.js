/* CPM Core Connections Integrated III, chapter by chapter. Titles are the book's table of contents; topics are our own
   one-line summaries; every lesson links to CPM's homework help for the real problems. See CPM.md.
   Lesson titles come from Mathleaks' contents for the 2015 edition. Three lessons are not listed there (3.2.3, 3.2.4,
   12.2.3), and Mathleaks repeats 4.3.3's title "Percentiles" for 4.4.1, whose homework is about cross-sections, so
   those four titles are null. Two obvious misspellings in the source ("Divison", "Trigonometic") are corrected. */
import { ACADEMY } from '../core/content.ts';

ACADEMY.cpmBook({
  id: 'int3',
  title: 'Core Connections Integrated III',
  short: 'Integrated III',
  band: 'High school',
  grade: 11,
  icon: 'INT3',
  hue: 20,
  homework: 'https://homework.cpm.org/category/CCI_CT/textbook/int3',
  sources: [
    'https://mathleaks.com/study/core-connections-integrated-iii-2015',
    'https://mathleaks.com/study/core-connections-integrated-iii-2015/1-section-1-1',
    'https://mathleaks.com/study/core-connections-integrated-iii-2015/1-section-1-2',
    'https://mathleaks.com/study/core-connections-integrated-iii-2015/2-section-2-1',
    'https://mathleaks.com/study/core-connections-integrated-iii-2015/2-section-2-2',
    'https://mathleaks.com/study/core-connections-integrated-iii-2015/2-section-2-3',
    'https://mathleaks.com/study/core-connections-integrated-iii-2015/3-section-3-1',
    'https://mathleaks.com/study/core-connections-integrated-iii-2015/3-section-3-2',
    'https://mathleaks.com/study/core-connections-integrated-iii-2015/4-section-4-1',
    'https://mathleaks.com/study/core-connections-integrated-iii-2015/4-section-4-2',
    'https://mathleaks.com/study/core-connections-integrated-iii-2015/4-section-4-3',
    'https://mathleaks.com/study/core-connections-integrated-iii-2015/4-section-4-4',
    'https://mathleaks.com/study/core-connections-integrated-iii-2015/5-section-5-1',
    'https://mathleaks.com/study/core-connections-integrated-iii-2015/5-section-5-2',
    'https://mathleaks.com/study/core-connections-integrated-iii-2015/6-section-6-1',
    'https://mathleaks.com/study/core-connections-integrated-iii-2015/6-section-6-2',
    'https://mathleaks.com/study/core-connections-integrated-iii-2015/6-section-6-3',
    'https://mathleaks.com/study/core-connections-integrated-iii-2015/7-section-7-1',
    'https://mathleaks.com/study/core-connections-integrated-iii-2015/7-section-7-2',
    'https://mathleaks.com/study/core-connections-integrated-iii-2015/8-section-8-1',
    'https://mathleaks.com/study/core-connections-integrated-iii-2015/8-section-8-2',
    'https://mathleaks.com/study/core-connections-integrated-iii-2015/8-section-8-3',
    'https://mathleaks.com/study/core-connections-integrated-iii-2015/9-section-9-1',
    'https://mathleaks.com/study/core-connections-integrated-iii-2015/9-section-9-2',
    'https://mathleaks.com/study/core-connections-integrated-iii-2015/10-section-10-1',
    'https://mathleaks.com/study/core-connections-integrated-iii-2015/10-section-10-2',
    'https://mathleaks.com/study/core-connections-integrated-iii-2015/10-section-10-3',
    'https://mathleaks.com/study/core-connections-integrated-iii-2015/11-section-11-1',
    'https://mathleaks.com/study/core-connections-integrated-iii-2015/11-section-11-2',
    'https://mathleaks.com/study/core-connections-integrated-iii-2015/12-section-12-1',
    'https://mathleaks.com/study/core-connections-integrated-iii-2015/12-section-12-2',
    'https://homework.cpm.org/category/CCI_CT/textbook/int3',
    'https://homework.cpm.org/category/CCI_CT/textbook/int3/chapter/3/lesson/3.2.3/problem/3-101',
    'https://homework.cpm.org/category/CCI_CT/textbook/int3/chapter/3/lesson/3.2.4/problem/3-109',
    'https://homework.cpm.org/category/CCI_CT/textbook/int3/chapter/4/lesson/4.4.1/problem/4-104',
    'https://homework.cpm.org/category/CCI_CT/textbook/int3/chapter/12/lesson/12.2.3/problem/12-108',
  ],
  chapters: [
    {
      n: 1,
      title: 'Investigations and Functions',
      lessons: [
        {
          id: '1.1.1',
          title: 'Solving a Function Puzzle in Teams',
          topic: 'Matching a function’s graph, table, rule and story as a team, and explaining why each piece belongs.',
          skills: ['int1.evaluate-functions', 'int1.domain-range'],
        },
        {
          id: '1.1.2',
          title: 'Solving a Function Puzzle in Teams',
          topic:
            'Finishing the function puzzle and describing each function’s key features, such as its domain and range.',
          skills: ['alg1.domain-range', 'int1.domain-range'],
        },
        {
          id: '1.1.3',
          title: 'Function Investigation',
          topic:
            'Investigating a function in depth: its domain and range, intercepts, symmetry, asymptotes and where it rises or falls.',
          skills: ['alg1.domain-range', 'int1.domain-range'],
        },
        {
          id: '1.1.4',
          title: 'Combining Linear Functions',
          topic:
            'Combining two linear functions, for example by adding or multiplying them, and describing the graph of the new function.',
          skills: ['int1.combine-functions'],
        },
        {
          id: '1.2.1',
          title: 'Representing Points of Intersection',
          topic:
            'Finding where two graphs meet using graphs, tables and algebra, and explaining what the intersection means.',
          skills: ['int1.solve-systems', 'alg2.quadratic-systems', 'math8.solve-systems'],
        },
        {
          id: '1.2.2',
          title: 'Modeling a Geometric Relationship',
          topic:
            'Writing a function that models a changing geometric shape, then using its graph to answer questions about it.',
          skills: ['int3.area-models', 'int3.box-volume'],
        },
        {
          id: '1.2.3',
          title: 'Describing Data',
          topic:
            'Describing a set of data by its shape, center and spread, using the five-number summary and box plots.',
          skills: ['int1.center-and-spread', 'g6.spread'],
        },
      ],
    },
    {
      n: 2,
      title: 'Transformations of Parent Graphs',
      lessons: [
        {
          id: '2.1.1',
          title: 'Transforming Quadratic Functions',
          topic: 'Seeing how a, h and k in y = a(x − h)² + k stretch, flip and shift the graph of y = x².',
          skills: ['int2.transformations', 'alg1.vertex-form', 'int2.parabola-features'],
        },
        {
          id: '2.1.2',
          title: 'Modeling with Parabolas',
          topic:
            'Writing the equation of a parabola in graphing form to model a real arc, such as the path of a thrown ball.',
          skills: ['int2.quadratic-models', 'alg1.vertex-form'],
        },
        {
          id: '2.2.1',
          title: 'Transforming Other Parent Graphs',
          topic:
            'Applying the same shifts and stretches to other parent graphs, such as y = x³, y = √x, y = |x| and y = 1/x.',
          skills: ['alg2.shifts-reflections', 'alg2.stretches', 'alg1.piecewise-functions'],
        },
        {
          id: '2.2.2',
          title: 'Describing (h,k) for Each Family of Functions',
          topic: 'Finding the point (h, k) that locates each family of graphs, and writing an equation from it.',
          skills: ['alg2.shifts-reflections', 'alg1.piecewise-functions'],
        },
        {
          id: '2.2.3',
          title: 'Transformations of Functions',
          topic: 'Using the general form y = a·f(x − h) + k to transform any function and predict its new graph.',
          skills: ['alg2.shifts-reflections', 'alg2.stretches'],
        },
        {
          id: '2.2.4',
          title: 'Transforming Non-Functions',
          topic:
            'Shifting and stretching relations that are not functions, such as circles, and writing their equations.',
          skills: ['int2.circle-equation', 'geo.circle-equation'],
        },
        {
          id: '2.2.5',
          title: 'Developing a Mathematical Model',
          topic:
            'Choosing a parent function and transforming it to fit data from a real situation, then using the model.',
          skills: ['alg2.choose-model', 'alg2.model-predict'],
        },
        {
          id: '2.3.1',
          title: 'Completing the Square',
          topic: 'Completing the square to rewrite a quadratic or a circle equation in graphing form.',
          skills: ['int2.complete-the-square', 'geo.circle-center-radius', 'alg1.vertex-form'],
        },
      ],
    },
    {
      n: 3,
      title: 'Solving and Inequalities',
      lessons: [
        {
          id: '3.1.1',
          title: 'Strategies for Solving Equations',
          topic:
            'Choosing a strategy to solve an equation: rewriting it, undoing operations, looking inside, or clearing fractions.',
          skills: [
            'int1.multistep-equations',
            'alg1.absolute-value-equations',
            'alg2.radical-equations',
            'int3.rational-equations',
          ],
        },
        {
          id: '3.1.2',
          title: 'Solving Equations Graphically',
          topic: 'Solving an equation by graphing each side as a function and reading where the two graphs cross.',
          skills: ['alg2.quadratic-systems', 'int1.solve-systems'],
        },
        {
          id: '3.1.3',
          title: 'Multiple Solutions to Systems of Equations',
          topic:
            'Solving systems that mix lines, parabolas and other curves, which can have no solution, one, or several.',
          skills: ['alg2.quadratic-systems', 'math8.systems-solutions'],
        },
        {
          id: '3.1.4',
          title: 'Using Systems of Equations to Solve Problems',
          topic: 'Writing and solving a system of equations to answer a word problem.',
          skills: ['int1.systems-word-problems', 'alg1.solve-systems'],
        },
        {
          id: '3.2.1',
          title: 'Solving Inequalities with One or Two Variables',
          topic:
            'Solving inequalities in one variable on a number line, and graphing inequalities in two variables as shaded regions.',
          skills: ['int1.inequalities', 'alg1.linear-inequalities', 'alg1.compound-inequalities'],
        },
        {
          id: '3.2.2',
          title: 'Using Systems to Solve a Problem',
          topic:
            'Graphing a system of inequalities to find the region of points that meet every condition in a problem.',
          skills: ['alg1.linear-inequalities'],
        },
        {
          id: '3.2.3',
          title: null,
          topic:
            'More systems of inequalities: graphing the region they share and writing the inequalities that describe a region.',
          skills: ['alg1.linear-inequalities'],
        },
        {
          id: '3.2.4',
          title: null,
          topic: 'Applying systems of equations and inequalities, including ones with a parabola, to solve problems.',
          skills: ['alg1.linear-inequalities', 'alg2.quadratic-systems'],
        },
      ],
    },
    {
      n: 4,
      title: 'Normal Distributions and Geometric Modeling',
      lessons: [
        {
          id: '4.1.1',
          title: 'Survey Design',
          topic: 'Writing fair survey questions and spotting wording that pushes people toward a particular answer.',
          skills: ['int3.survey-questions'],
        },
        {
          id: '4.1.2',
          title: 'Samples and the Role of Randomness',
          topic: 'Why a random sample gives a fair picture of a population, and how to choose one.',
          skills: ['int3.margin-of-error'],
        },
        {
          id: '4.1.3',
          title: 'Bias in Convenience Samples',
          topic: 'Seeing how convenience samples and other non-random samples can bias the results of a survey.',
          skills: ['int3.margin-of-error'],
        },
        {
          id: '4.2.1',
          title: 'Testing Cause and Effect with Experiments',
          topic:
            'Designing an experiment that randomly assigns subjects to treatment and control groups to test cause and effect.',
          skills: ['int3.study-types', 'int3.study-conclusions'],
        },
        {
          id: '4.2.2',
          title: 'Conclusions from Studies',
          topic: 'Deciding what conclusions a survey, an observational study or an experiment can and cannot support.',
          skills: ['int3.study-conclusions', 'int3.study-types'],
        },
        {
          id: '4.3.1',
          title: 'Relative Frequency Histograms',
          topic:
            'Making relative frequency histograms and reading off the share of the data that falls in an interval.',
          skills: ['int3.relative-frequency'],
        },
        {
          id: '4.3.2',
          title: 'The Normal Probability Density Function',
          topic: 'Modeling data with a normal curve and using its mean and standard deviation to find probabilities.',
          skills: ['int3.normal-distribution'],
        },
        {
          id: '4.3.3',
          title: 'Percentiles',
          topic:
            'Using z-scores and the normal model to find percentiles and to compare values from different distributions.',
          skills: ['int3.normal-distribution'],
        },
        {
          id: '4.4.1',
          title: null,
          topic: 'Picturing the cross-sections of solids, and the solids made by spinning a flat shape around an axis.',
          skills: ['int3.cross-sections', 'int3.volume-cavalieri'],
        },
        {
          id: '4.4.2',
          title: 'Modeling with Geometric Solids',
          topic:
            'Modeling real objects with prisms, cylinders, cones and spheres to estimate their volume and surface area.',
          skills: ['geo.volume', 'math8.volume', 'geo.surface-area', 'int3.volume-cavalieri'],
        },
        {
          id: '4.4.3',
          title: 'Designing to Meet Constraints',
          topic:
            'Designing an object to meet size or cost limits, using volume and surface area to compare the options.',
          skills: ['geo.volume', 'geo.surface-area'],
        },
      ],
    },
    {
      n: 5,
      title: 'Inverses and Logarithms',
      lessons: [
        {
          id: '5.1.1',
          title: 'Undo Equations',
          topic: 'Undoing a function’s steps in reverse order to find the input that gives a known output.',
          skills: ['int3.inverse-functions', 'pre.inverse-functions'],
        },
        {
          id: '5.1.2',
          title: 'Using a Graph to Determine an Inverse',
          topic: 'Finding an inverse by reflecting a graph over the line y = x, which swaps the x- and y-values.',
          skills: ['int3.inverse-functions', 'pre.inverse-functions'],
        },
        {
          id: '5.1.3',
          title: 'More Inverse Functions',
          topic:
            'Finding inverses with algebra, restricting the domain when needed, and checking by composing the two functions.',
          skills: ['pre.inverse-functions', 'int3.inverse-functions', 'pre.composite-functions'],
        },
        {
          id: '5.2.1',
          title: 'The Inverse of an Exponential Function',
          topic:
            'Looking for the function that undoes an exponential, using its table and its graph reflected over y = x.',
          skills: ['int3.log-properties', 'alg2.evaluate-logs'],
        },
        {
          id: '5.2.2',
          title: 'Defining the Inverse of an Exponential Function',
          topic: 'Defining a logarithm as an exponent, and rewriting exponential equations in log form and back.',
          skills: ['alg2.evaluate-logs', 'int3.log-properties'],
        },
        {
          id: '5.2.3',
          title: 'Defining the Inverse of an Exponential Function',
          topic:
            'Practicing the meaning of a logarithm: evaluating logs and switching between log form and exponential form.',
          skills: ['int3.log-properties', 'alg2.evaluate-logs', 'int3.exp-log-equations'],
        },
        {
          id: '5.2.4',
          title: 'Transformations of Logarithmic Functions',
          topic:
            'Graphing logarithmic functions and shifting or stretching them, keeping track of the asymptote and domain.',
          skills: ['alg2.shifts-reflections', 'alg2.stretches'],
        },
      ],
    },
    {
      n: 6,
      title: 'Simulating Sampling Variability',
      lessons: [
        {
          id: '6.1.1',
          title: 'Simulations of Probability',
          topic: 'Designing a simulation with random numbers to estimate the probability of a chance event.',
          skills: ['int3.simulations'],
        },
        {
          id: '6.1.2',
          title: 'More Simulations of Probability',
          topic: 'Running more simulations, and comparing the estimated probabilities with the theoretical ones.',
          skills: ['int3.simulations', 'int2.compound-probability'],
        },
        {
          id: '6.1.3',
          title: 'Simulating Sampling Variability',
          topic:
            'Simulating many random samples to see how much sample results vary, and estimating a margin of error.',
          skills: ['int3.margin-of-error'],
        },
        {
          id: '6.2.1',
          title: 'Statistical Test Using Sampling Variability',
          topic: 'Using simulated sampling variability to judge whether a claim about a population is believable.',
          skills: ['int3.margin-of-error'],
        },
        {
          id: '6.2.2',
          title: 'Variability in Experimental Results',
          topic:
            'Re-randomizing experiment results to decide whether a difference between two groups could just be chance.',
          skills: ['int3.randomization-tests'],
        },
        {
          id: '6.2.3',
          title: 'Quality Control',
          topic:
            'Using the normal distribution to set limits for a manufacturing process and spot products that fall outside them.',
          skills: ['int3.normal-distribution'],
        },
        {
          id: '6.2.4',
          title: 'Statistical Process Control',
          topic: 'Reading a control chart to decide whether a process is running normally or needs to be checked.',
          skills: ['int3.normal-distribution'],
        },
        {
          id: '6.3.1',
          title: 'Analyzing Decisions and Strategies',
          topic:
            'Using probability and expected value to compare strategies and to decide whether a game or choice is fair.',
          skills: ['int2.expected-value', 'pre.compound-probability'],
        },
      ],
    },
    {
      n: 7,
      title: 'Logarithms and Triangles',
      lessons: [
        {
          id: '7.1.1',
          title: 'Using Logarithms to Solve Exponential Equations',
          topic: 'Solving equations with the variable in the exponent by taking a logarithm of both sides.',
          skills: ['alg2.solve-exponential', 'int3.exp-log-equations'],
        },
        {
          id: '7.1.2',
          title: 'Investigating the Properties of Logarithms',
          topic:
            'Discovering the product, quotient and power properties of logarithms and using them to rewrite expressions.',
          skills: ['int3.log-properties', 'alg2.evaluate-logs'],
        },
        {
          id: '7.1.3',
          title: 'Writing Equations of Exponential Functions',
          topic: 'Writing an exponential equation y = ab^x from two points or from a table of values.',
          skills: ['int1.exponential-from-table', 'alg2.exponential-models'],
        },
        {
          id: '7.1.4',
          title: 'An Application of Logarithms',
          topic:
            'Using logarithms to answer a real question, such as how long something takes to grow or decay to a target amount.',
          skills: ['int3.exp-log-models', 'alg2.solve-exponential'],
        },
        {
          id: '7.2.1',
          title: 'Determining Missing Parts of Triangles',
          topic: 'Finding the missing sides, angles and area of triangles, including triangles without a right angle.',
          skills: ['int2.solve-right-triangles', 'int3.law-of-sines'],
        },
        {
          id: '7.2.2',
          title: 'Law of Sines',
          topic:
            'Using the law of sines to find a missing side or angle when you know an angle and the side opposite it.',
          skills: ['int3.law-of-sines', 'pre.law-of-sines-cosines'],
        },
        {
          id: '7.2.3',
          title: 'Law of Cosines',
          topic:
            'Using the law of cosines to find a side from two sides and the angle between them, or an angle from three sides.',
          skills: ['int3.law-of-cosines', 'pre.law-of-sines-cosines'],
        },
        {
          id: '7.2.4',
          title: 'The Ambiguous Case',
          topic:
            'Seeing why two sides and an angle not between them can give two triangles, one, or none, and finding each one.',
          skills: ['int3.ambiguous-case', 'pre.law-of-sines-cosines', 'int3.law-of-sines'],
        },
        {
          id: '7.2.5',
          title: 'Choosing a Tool',
          topic:
            'Deciding whether right-triangle trig, the law of sines or the law of cosines fits a triangle problem, then solving it.',
          skills: [
            'int3.law-of-cosines',
            'int3.law-of-sines',
            'pre.law-of-sines-cosines',
            'int2.solve-right-triangles',
          ],
        },
      ],
    },
    {
      n: 8,
      title: 'Polynomials',
      lessons: [
        {
          id: '8.1.1',
          title: 'Sketching Graphs of Polynomial Functions',
          topic: 'Sketching a polynomial from its factored form, using its zeros, its degree and its end behavior.',
          skills: ['int3.poly-graphs', 'alg2.zeros-multiplicity', 'alg2.end-behavior'],
        },
        {
          id: '8.1.2',
          title: 'More Graphs of Polynomial Functions',
          topic:
            'Seeing how a repeated factor makes a graph bounce or flatten at a zero, and how the degree limits the turns.',
          skills: ['alg2.zeros-multiplicity', 'int3.poly-graphs', 'alg2.end-behavior'],
        },
        {
          id: '8.1.3',
          title: 'Stretch Factors for Polynomial Functions',
          topic:
            'Writing a polynomial’s equation from its graph, using one more point on the graph to find the stretch factor.',
          skills: ['alg2.zeros-multiplicity', 'int3.poly-graphs'],
        },
        {
          id: '8.2.1',
          title: 'Writing Equations Using Complex Roots',
          topic:
            'Writing polynomial equations from given roots, including complex roots, which come in conjugate pairs.',
          skills: ['int3.poly-from-roots', 'alg2.complex-operations', 'int2.complex-arithmetic'],
        },
        {
          id: '8.2.2',
          title: 'More Real and Complex Roots',
          topic:
            'Finding all the real and complex roots of a polynomial, and linking them to where its graph meets the x-axis.',
          skills: ['int3.rational-roots', 'int2.quadratic-formula', 'int3.poly-from-roots', 'int2.imaginary-numbers'],
        },
        {
          id: '8.3.1',
          title: 'Polynomial Division',
          topic:
            'Dividing polynomials with long division or an area model, and using the remainder to test for factors.',
          skills: ['int3.poly-division', 'alg2.divide-polynomials', 'alg2.remainder-theorem'],
        },
        {
          id: '8.3.2',
          title: 'Factors and Rational Zeros',
          topic: 'Using the possible rational zeros and division to factor a polynomial and find all of its zeros.',
          skills: ['int3.rational-roots', 'int3.poly-factor', 'int3.poly-graphs', 'alg2.remainder-theorem'],
        },
        {
          id: '8.3.3',
          title: 'An Application of Polynomials',
          topic: 'Building a polynomial model for a real situation and using its graph to find the best value.',
          skills: ['int3.box-volume', 'int3.area-models'],
        },
        {
          id: '8.3.4',
          title: 'Special Cases of Factoring',
          topic: 'Factoring special forms such as sums and differences of cubes and polynomials in quadratic form.',
          skills: ['alg2.factor-cubes', 'alg2.factor-grouping', 'int2.difference-of-squares', 'int3.poly-factor'],
        },
      ],
    },
    {
      n: 9,
      title: 'Trigonometric Functions',
      lessons: [
        {
          id: '9.1.1',
          title: 'Introduction to Periodic Models',
          topic:
            'Recognizing patterns that repeat, like the height of a Ferris wheel seat, and describing them over time.',
          skills: ['int3.sinusoid-graphs', 'alg2.sinusoids'],
        },
        {
          id: '9.1.2',
          title: 'Graphing the Sine Function',
          topic: 'Graphing y = sin x by unwrapping the unit circle and plotting the height of the point at each angle.',
          skills: ['int3.sinusoid-graphs', 'int3.unit-circle'],
        },
        {
          id: '9.1.3',
          title: 'Unit Circle ↔ Graph',
          topic: 'Linking points on the unit circle to points on the sine graph, working in both directions.',
          skills: ['int3.unit-circle', 'alg2.unit-circle'],
        },
        {
          id: '9.1.4',
          title: 'Graphing and Interpreting the Cosine Function',
          topic: 'Graphing y = cos x from the unit circle and comparing it with the sine graph.',
          skills: ['int3.sinusoid-graphs', 'int3.unit-circle'],
        },
        {
          id: '9.1.5',
          title: 'Defining a Radian',
          topic:
            'Measuring angles in radians, where one radian cuts off an arc as long as the radius, and converting to degrees.',
          skills: ['int3.unit-circle', 'alg2.unit-circle', 'geo.arc-sector'],
        },
        {
          id: '9.1.6',
          title: 'Building a Unit Circle',
          topic:
            'Using special right triangles to find exact sine and cosine values for angles all the way around the unit circle.',
          skills: ['int3.unit-circle', 'alg2.unit-circle', 'geo.pythagorean-special'],
        },
        {
          id: '9.1.7',
          title: 'The Tangent Function',
          topic: 'Defining tangent on the unit circle and graphing y = tan x, with its period and its asymptotes.',
          skills: ['int3.tangent-function', 'int3.unit-circle'],
        },
        {
          id: '9.2.1',
          title: 'Transformations of y = sin(x)',
          topic:
            'Shifting and stretching the sine graph: changing its amplitude and moving it up, down, left or right.',
          skills: ['int3.sinusoid-graphs', 'alg2.sinusoids', 'alg2.shifts-reflections'],
        },
        {
          id: '9.2.2',
          title: 'One More Parameter for a Periodic Function',
          topic: 'Adding a parameter inside the sine function that squeezes or stretches its graph horizontally.',
          skills: ['alg2.sinusoids', 'int3.sinusoid-graphs'],
        },
        {
          id: '9.2.3',
          title: 'Period of a Trigonometric Function',
          topic:
            'Finding the period of a sine or cosine function from its equation, and writing an equation with a given period.',
          skills: ['alg2.sinusoids', 'int3.sinusoid-graphs'],
        },
        {
          id: '9.2.4',
          title: 'Graph ↔ Equation',
          topic: 'Writing a sine or cosine equation from its graph, and sketching the graph from an equation.',
          skills: ['int3.sinusoid-graphs', 'alg2.sinusoids'],
        },
      ],
    },
    {
      n: 10,
      title: 'Series',
      lessons: [
        {
          id: '10.1.1',
          title: 'Introduction to Arithmetic Series',
          topic:
            'Adding up the terms of an arithmetic sequence, using shortcuts such as pairing the first and last terms.',
          skills: ['int3.arithmetic-series', 'pre.finite-series'],
        },
        {
          id: '10.1.2',
          title: 'More Arithmetic Series',
          topic: 'Finding sums of arithmetic series in real situations by counting the terms and pairing them up.',
          skills: ['int3.arithmetic-series', 'pre.finite-series'],
        },
        {
          id: '10.1.3',
          title: 'General Arithmetic Series',
          topic: 'Writing a general formula for the sum of any arithmetic series, and using it.',
          skills: ['int3.arithmetic-series', 'pre.finite-series'],
        },
        {
          id: '10.1.4',
          title: 'Summation Notation and Combinations of Series',
          topic: 'Writing and evaluating series in sigma (Σ) notation, and splitting a series into simpler series.',
          skills: ['pre.finite-series', 'int3.arithmetic-series'],
        },
        {
          id: '10.1.5',
          title: 'Mathematical Induction',
          topic: 'Proving that a formula works for every positive whole number by mathematical induction.',
          skills: ['int3.induction'],
        },
        {
          id: '10.2.1',
          title: 'Geometric Series',
          topic:
            'Finding the sum of a geometric series with a formula, in problems such as savings that double each week.',
          skills: ['int3.geometric-series', 'pre.finite-series'],
        },
        {
          id: '10.2.2',
          title: 'Infinite Series',
          topic: 'Deciding when an infinite geometric series adds up to a finite number, and finding that sum.',
          skills: ['pre.infinite-geometric-series'],
        },
        {
          id: '10.3.1',
          title: 'Using a Binomial Probability Model',
          topic:
            'Finding the probability of a given number of successes in repeated independent trials with a binomial model.',
          skills: ['int3.binomial-probability', 'pre.permutations-combinations', 'pre.compound-probability'],
        },
        {
          id: '10.3.2',
          title: "Pascal's Triangle and the Binomial Theorem",
          topic: 'Expanding powers such as (a + b)ⁿ using Pascal’s triangle and combinations.',
          skills: ['int3.binomial-theorem', 'pre.permutations-combinations'],
        },
        {
          id: '10.3.3',
          title: 'The Number e',
          topic: 'Meeting the number e through compound interest, and using it in continuous growth models.',
          skills: ['int3.exp-log-models', 'int3.exp-log-equations'],
        },
      ],
    },
    {
      n: 11,
      title: 'Rational Expressions and Three-Variable Systems',
      lessons: [
        {
          id: '11.1.1',
          title: 'Simplifying Rational Expressions',
          topic:
            'Simplifying rational expressions by factoring and canceling common factors, noting the excluded values.',
          skills: ['int3.rational-simplify'],
        },
        {
          id: '11.1.2',
          title: 'Multiplying and Dividing Rational Expressions',
          topic: 'Multiplying and dividing rational expressions by factoring everything first and then simplifying.',
          skills: ['int3.rational-simplify'],
        },
        {
          id: '11.1.3',
          title: 'Adding and Subtracting Rational Expressions',
          topic: 'Adding and subtracting rational expressions by rewriting them over a common denominator.',
          skills: ['int3.rational-add'],
        },
        {
          id: '11.1.4',
          title: 'Operations with Rational Expressions',
          topic: 'Combining all four operations on rational expressions and simplifying the result.',
          skills: ['int3.rational-add', 'int3.rational-simplify'],
        },
        {
          id: '11.2.1',
          title: 'Creating a Three-Dimensional Model',
          topic: 'Building a three-dimensional coordinate system and plotting points with x, y and z coordinates.',
          skills: ['int3.points-3d'],
        },
        {
          id: '11.2.2',
          title: 'Graphing Equations in Three Dimensions',
          topic:
            'Graphing a linear equation in three variables as a plane, using the points where it crosses each axis.',
          skills: ['int3.plane-intercepts', 'int3.points-3d'],
        },
        {
          id: '11.2.3',
          title: 'Solving Systems of Three Equations with Three Variables',
          topic: 'Solving a system of three linear equations in three variables by elimination.',
          skills: ['int3.three-variable-systems'],
        },
        {
          id: '11.2.4',
          title: 'Using Systems of Three Equations for Curve Fitting',
          topic: 'Finding the parabola through three given points by setting up and solving a three-variable system.',
          skills: ['int3.curve-fitting', 'int3.three-variable-systems'],
        },
      ],
    },
    {
      n: 12,
      title: 'Analytic Trigonometry',
      lessons: [
        {
          id: '12.1.1',
          title: 'Analyzing Trigonometric Equations',
          topic:
            'Solving trig equations by isolating the trig function and using the unit circle to find every solution.',
          skills: ['int3.trig-equations', 'pre.trig-equations'],
        },
        {
          id: '12.1.2',
          title: 'Solutions to Trigonometric Equations',
          topic:
            'Describing all the solutions of a trig equation, using its period to write the infinitely many answers.',
          skills: ['pre.trig-equations', 'int3.trig-equations'],
        },
        {
          id: '12.1.3',
          title: 'Inverses of Trigonometric Functions',
          topic: 'Using inverse sine, cosine and tangent, and seeing why each one gives angles from only one range.',
          skills: ['pre.inverse-trig', 'int3.trig-equations'],
        },
        {
          id: '12.1.4',
          title: 'Reciprocal Trigonometric Functions',
          topic:
            'Defining secant, cosecant and cotangent as the reciprocals of cosine, sine and tangent, and using them.',
          skills: ['int3.reciprocal-trig', 'pre.trig-identities'],
        },
        {
          id: '12.2.1',
          title: 'Trigonometric Identities',
          topic: 'Finding equations that hold for every angle, such as sin²θ + cos²θ = 1, and using them to simplify.',
          skills: ['pre.trig-identities'],
        },
        {
          id: '12.2.2',
          title: 'Proving Trigonometric Identities',
          topic: 'Proving a trig identity by rewriting one side step by step until it matches the other side.',
          skills: ['pre.trig-identities'],
        },
        {
          id: '12.2.3',
          title: null,
          topic: 'Using the angle sum and difference identities to find exact trig values, such as the sine of 15°.',
          skills: ['int3.sum-difference-identities'],
        },
      ],
    },
  ],
});
