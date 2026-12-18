export interface Detail {
  objective: string;
  chapters: [title: string, hours: number, topics: string][];
  labs?: string[];
  refs?: string[];
}

export const DETAILS: Record<string, Detail> = {
  "ENCT 101": {
    objective:
      "Builds a solid foundation in programming principles and practical C skills: variables, data types, control structures and functions, then pointers, structures, file handling and the standard library, finishing with a group project.",
    chapters: [
      ["Introduction to Computer Programming", 3, "Program and programming language; types and generations of languages; problem solving: analysis, algorithm and flowchart, programming, compilation and linking, debugging and testing, documentation"],
      ["Overview of C Programming", 3, "History and importance of C; headers and library functions; structure of a C program; preprocessor directives; tokens; type casting; data types, variables and constants; compiler and IDE"],
      ["Operators and Expressions", 4, "Arithmetic, relational, logical, assignment, increment/decrement, conditional, bitwise and special operators; comma and sizeof; type conversion; precedence and associativity"],
      ["Input and Output", 3, "Unformatted I/O (character, string); formatted I/O (control string, scanf, printf)"],
      ["Control Structures", 8, "Simple and compound statements; branching (if, if-else, nested, else-if ladder, switch, goto); looping (for, while, do while, nested); break and continue"],
      ["Array and Pointer", 7, "One-, two- and multidimensional arrays; strings and string functions; pointer declaration and arithmetic; pointers and arrays"],
      ["User-defined Functions", 6, "Function definition, prototype, parameters; storage class; scope rules; categories of functions; recursion; call by value and reference; passing arrays and strings"],
      ["Structures", 5, "Defining, declaring and initializing; array of structures; arrays, pointers and structures as members; passing and returning structures"],
      ["File Management", 4, "Binary and text files; opening modes; character, string, formatted and record I/O; random access; error handling"],
      ["Recent Trends in Programming", 2, "Introduction to OOP; class, method and object; procedural vs OOP; overview of other high-level languages"],
    ],
    labs: [
      "Introduction and demonstrations of projects written in C", "Formatted and unformatted input/output",
      "Branching in control structure", "Looping in control structure", "Arrays", "Strings", "Pointers",
      "User-defined functions", "Structures", "File handling", "Group project (maximum 4 students per group)",
    ],
    refs: [
      "Lafore, R. (1993). The Waite Group's C Programming Using Turbo C++. SAMS Publishing.",
      "Balagurusamy, E. (2019). Programming in ANSI C (8th ed.). McGraw Hill Education.",
      "Gottfried, B. S. (2010). Programming with C (3rd ed.). McGraw Hill Education.",
    ],
  },
};