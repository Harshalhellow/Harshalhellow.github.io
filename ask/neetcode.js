// Reviewed C++ examples, grouped by practice topic. Each number identifies
// the submission described here, even if more attempts are added later.
const neetcodeNotes = {
  'Arrays and hashing': {
    'two-integer-sum': [3, 'He stores earlier values and their indices in a hash map and checks for each number’s complement.'],
    'anagram-groups': [3, 'He groups words in an ordered map keyed by the counts of all 26 letters.'],
    'valid-sudoku': [3, 'He uses separate hash maps to check for repeated digits in each row, column and 3×3 box.'],
    'duplicate-integer': [7, 'He sorts the numbers and checks whether any neighbouring values match.'],
    'is-anagram': [7, 'He counts characters in two hash maps and compares their frequencies after checking the string lengths.'],
    'longest-consecutive-sequence': [10, 'He stores numbers in a hash map and counts consecutive runs starting at numbers with no predecessor.'],
    'products-of-array-discluding-self': [5, 'He computes separate prefix and suffix products, then multiplies them at each position.'],
    'string-encode-and-decode': [3, 'He prefixes each string with its length and a hash sign so the decoder knows how many characters to read.'],
    'top-k-elements-in-list': [3, 'He counts occurrences with a hash map and groups numbers into buckets by frequency.']
  },
  'Two pointers': {
    'three-integer-sum': [14, 'He sorts the array, fixes one value and moves two pointers to find matching pairs while skipping duplicates.'],
    'trapping-rain-water': [4, 'He moves two pointers inward and tracks the tallest barrier seen on each side to calculate trapped water.'],
    'is-palindrome': [4, 'He moves two pointers inwards, skipping non-alphanumeric characters and comparing letters without regard to case.'],
    'max-water-container': [2, 'He tracks the largest area while moving two pointers inward, advancing the shorter side first.'],
    'two-integer-sum-ii': [6, 'He moves two pointers inward based on whether their values sum to more or less than the target.']
  },
  'Sliding window': {
    'sliding-window-maximum': [2, 'He tracks frequencies in an ordered map and reads the largest key as the window moves.'],
    'longest-substring-without-duplicates': [2, 'He counts characters in a sliding window and advances its left edge until the duplicate disappears.'],
    'buy-and-sell-crypto': [3, 'He tracks the lowest purchase price so far and compares potential profits at later prices.'],
    'longest-repeating-substring-with-replacement': [2, 'He tracks character counts and shrinks a sliding window when its length exceeds the highest frequency seen plus k.'],
    'minimum-window-with-characters': [0, 'He uses two character frequency maps and shrinks a sliding window while it contains every required character.'],
    'permutation-string': [0, 'He compares two arrays of letter counts as a fixed-size window slides across the second string.']
  },
  'Stacks': {
    'daily-temperatures': [3, 'He keeps stacks of temperatures and indices to calculate how long each day waits for a warmer one.'],
    'validate-parentheses': [20, 'He pushes opening brackets onto a stack and checks each closing bracket against the most recent opening bracket.'],
    'minimum-stack': [11, 'He keeps a second stack of running minima, including duplicates, and updates both stacks on removal.'],
    'car-fleet': [6, 'He sorts cars by position and uses a stack to compare arrival times from front to back.'],
    'evaluate-reverse-polish-notation': [8, 'He pushes numbers onto a stack and replaces the top two with the result of each operation.'],
    'largest-rectangle-in-histogram': [4, 'He stores bar heights and starting positions on a monotonic stack to calculate rectangle areas.']
  },
  'Binary search': {
    'binary-search': [18, 'He checks the middle value and narrows the search range until he finds the target or exhausts the range.'],
    'median-of-two-sorted-arrays': [0, 'He uses binary search on the shorter array to partition both arrays around the median.'],
    'search-2d-matrix': [23, 'He uses binary search across the matrix, converting each midpoint into row and column indices with division and remainder.'],
    'eating-bananas': [4, 'He uses binary search to test eating speeds, rounding each pile’s time up to whole hours.'],
    'find-minimum-in-rotated-sorted-array': [4, 'He compares the midpoint with the leftmost value to narrow the search for the minimum.'],
    'find-target-in-rotated-sorted-array': [4, 'He checks which half is sorted and whether its range contains the target before narrowing the search.'],
    'time-based-key-value-store': [4, 'He stores timestamped values by key and uses binary search to find the latest value at or before a timestamp.']
  },
  'Linked lists': {
    'lru-cache': [0, 'He uses a hash map for lookups and a doubly linked list to track which key to evict.'],
    'reverse-a-linked-list': [2, 'He saves the next node before reversing each link, advancing through the list with three pointers.'],
    'linked-list-cycle-detection': [5, 'He advances one pointer twice as fast as the other and checks whether they meet.'],
    'add-two-numbers': [4, 'He adds digits in the longer linked list, carrying overflow into the next node.'],
    'copy-linked-list-with-random-pointer': [1, 'He matches nodes to their copies by index using two hash maps, then reconnects the random pointers.'],
    'find-duplicate-integer': [0, 'He treats array values as indices and uses slow and fast pointers to locate the start of a cycle.'],
    'merge-k-sorted-linked-lists': [0, 'He repeatedly scans the list heads and appends the smallest available node to the merged list.'],
    'merge-two-sorted-linked-lists': [0, 'He compares node values and rewires pointers to insert nodes from the second list into the first.'],
    'remove-node-from-end-of-linked-list': [1, 'He reverses the list, removes the nth node and reverses the remaining nodes again.'],
    'reorder-linked-list': [0, 'He finds the midpoint with slow and fast pointers, reverses the second half and interleaves the nodes.'],
    'reverse-nodes-in-k-group': [0, 'He counts the nodes, reverses each complete group of k and reattaches any remaining nodes.']
  },
  'Binary trees': {
    'binary-tree-maximum-path-sum': [3, 'He uses depth-first search to compare paths through each node and returns the best single branch to its parent.'],
    'level-order-traversal-of-binary-tree': [1, 'He visits the tree recursively and groups each value by depth.'],
    'kth-smallest-integer-in-bst': [1, 'He records node values during an inorder traversal and reads the kth entry from the resulting vector.'],
    'balanced-binary-tree': [4, 'He compares subtree heights recursively, returning a negative value to signal an imbalance.'],
    'binary-tree-diameter': [1, 'He adds the left and right subtree heights at each node to track the longest path.'],
    'binary-tree-from-preorder-and-inorder-traversal': [2, 'He takes each root from preorder, splits the inorder sequence there and recursively builds both subtrees.'],
    'binary-tree-right-side-view': [4, 'He visits right branches first and records the first node reached at each depth.'],
    'count-good-nodes-in-binary-tree': [2, 'He passes the largest value seen along each path down the tree and counts nodes that match or exceed it.'],
    'depth-of-binary-tree': [1, 'He recursively compares the depths of both subtrees and adds one for the current node.'],
    'invert-a-binary-tree': [1, 'He swaps each node’s left and right children, then recursively visits both subtrees.'],
    'lowest-common-ancestor-in-binary-search-tree': [2, 'He follows the branch containing both values until the current node lies between them or matches one.'],
    'same-binary-tree': [1, 'He recursively compares corresponding nodes, checking both their values and whether either node is missing.'],
    'serialize-and-deserialize-binary-tree': [0, 'He records node values and missing children in preorder, then recursively rebuilds the tree from that sequence.'],
    'subtree-of-a-binary-tree': [3, 'He searches for matching root values and recursively compares the structure and values of candidate subtrees.'],
    'valid-binary-search-tree': [7, 'He recursively narrows the allowed value range as he descends into each left and right subtree.']
  },
  'Heaps and priority queues': {
    'find-median-in-a-data-stream': [0, 'He keeps the lower values in a max-heap and the higher ones in a min-heap to track the median.'],
    'k-closest-points-to-origin': [0, 'He uses a max-heap to discard the farthest point whenever the heap contains more than k points.'],
    'kth-largest-integer-in-a-stream': [0, 'He updates a min-heap with each new value, removing the minimum whenever the size exceeds k.'],
    'design-twitter-feed': [5, 'He timestamps posts and uses a min-heap to keep up to ten recent posts from the user and followed accounts.'],
    'kth-largest-element-in-an-array': [0, 'He keeps the k largest values in a min-heap and returns the smallest of those values.'],
    'last-stone-weight': [0, 'He removes the two heaviest stones from a max-heap and reinserts any difference in weight.'],
    'task-scheduling': [0, 'He uses a priority queue for available task frequencies and a separate queue for tasks in cooldown.']
  },
  'Backtracking': {
    'n-queens': [0, 'He uses backtracking to place queens, tracking occupied columns and diagonals and undoing each placement before trying another.'],
    'permutations': [0, 'He builds permutations recursively, removing each chosen number and restoring it when he backtracks.'],
    'search-for-word': [3, 'He marks visited cells during a recursive search and restores them as he backtracks.'],
    'combination-target-sum-ii': [0, 'He sorts the candidates and skips duplicate values at each level of the backtracking search.'],
    'combination-target-sum': [2, 'He recursively explores reusing a number or skipping it, stopping once the sum exceeds the target.'],
    'combinations-of-a-phone-number': [3, 'He maps digits to letters and builds combinations by adding and removing one letter at a time.'],
    'generate-parentheses': [0, 'He uses backtracking and adds a closing parenthesis only when an opening one remains unmatched.'],
    'palindrome-partitioning': [0, 'He checks substrings with two pointers and uses recursive backtracking to explore partitions made entirely of palindromes.'],
    'subsets-ii': [0, 'He sorts the input and skips repeated values when exploring the branch that excludes a number.'],
    'subsets': [0, 'He starts with the empty subset and recursively explores including or excluding each number.']
  },
  'Tries': {
    'implement-prefix-tree': [1, 'He maps characters to child nodes and marks word endings to distinguish whole words from prefixes.'],
    'design-word-search-data-structure': [0, 'He stores words in a trie and explores child nodes recursively when a search includes a wildcard.'],
    'search-for-word-ii': [0, 'He builds a trie of target words and uses depth-first search to explore matching paths across the board.']
  },
  'Intervals': {
    'merge-intervals': [0, 'He sorts the intervals and extends the last result when the next interval overlaps it.'],
    'insert-new-interval': [0, 'He copies earlier intervals, expands the new interval across overlaps and appends the remaining intervals.'],
    'non-overlapping-intervals': [1, 'He sorts intervals, counts overlaps and keeps the earlier end time when two intervals overlap.'],
    'meeting-schedule-ii': [0, 'He sorts meeting start and end times separately, then uses two pointers to count overlapping meetings.'],
    'meeting-schedule': [1, 'He sorts meetings by start time and checks each start against the previous meeting’s end.'],
    'minimum-interval-including-query': [2, 'He sorts intervals and queries, then uses a min-heap to track the shortest interval covering each query.']
  }
};

if (typeof module !== 'undefined') module.exports = neetcodeNotes;
