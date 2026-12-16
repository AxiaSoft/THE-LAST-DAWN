from pathlib import Path
s=Path('tools/event_score.py').read_text();a=s.index('scores={');b=s.index('folder=Path',a);s=s[:a]+'''scores={
'command-theme':(61,4,[60,45,43,70],[38,39,38,33,38,34,39,38],['m','M','m','M','m','M','M','m'],[[0,1,7],[6],[],[1,0],[7,6,1],[0],[],[0]]),
'garden-theme':(67,3,[10,46,42,73],[53,48,50,46,53,43,48,53],['M','M','m','M','M','m','M','M'],[[4,7],[9,7,4],[2],[0],[4,7,12],[11,7],[2,4],[0]])}
'''+s[b:];exec(s)
