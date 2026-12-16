New index page sketch:
When you commit, git add both originals/tolstoy.png and src/assets/desk/tolstoy.webp. Cloudflare's build can't make the WebP itself, so without the committed copy the image will be missing on the live site. I added a CHANGELOG line, and nothing is committed.

  
Yoyo. explorer! drawn by exceptional engineering and novels.

Writing (underline)
feralscholars.substack.com

fiction lists:
- errata of good news. (with snippets, displayed on this website)
readlogs:
- fetch post, put it inside [](). the style should be a simple black underline with an excerpt - placeholder, that I'll add manually.
- the font should be same as existing site

Research areas (underline)
- create a kind of stellaris tree here like a cladogram
Engineering: electrode array chips [5], focused ultrasound [3], embedded programming [4], scientific computing, distributed computing [2], large scale data scraping [1]
Society: Mechanism design [1], microeconomics [2]
[1] means it is near recent in the cladogram

image of studying - ascending knowledge gradients at Minerva (class of 2028)

Sections.
Places traversed:
Shenzhen
Waterloo
Stockholm
Helsinki

San Francisco
... etc

Shelves:
- pull content from either curius or goodreads


Images, interactive effects and other styles:
- background: use walking.jpg
- https://shaders.paper.design/paper-texture#colorBack=d3d2ab&colorPaper=ffffff&colorShadow=b3b3b3&blending=1&distortion=-0.5&clip=false&angle=60&seed=49&roughness=0.4&roughnessSize=0.25&roughnessRows=0&fiber=0.4&fiberSize=0.5&folds=0&foldSizeX=1&foldSizeY=1&foldOffsetX=0.59&foldOffsetY=1&wrinkles=0&wrinkleSize=0.65&crumples=1&crumpleCount=4&drops=0&scale=0.9&fit=contain paper shader.
- try: bsp tiling from md pages containing each section. each time loading, the tiling configuration is preserved. this tiling uses no corner rounding and no gap between panes.
- an AMV is playing in a box inside the tiled page. there should be a shader applied to it to look coherent to the home page 
- sample video: https://youtu.be/Snvkb-GOuBw?si=Q4JwdMT6RQ4tqDwG
- hovering sometimes can show footnotes, like gwern
- make it easy to share quotes on the home page
- reader page for blog posts: to be designed. use current tree thingy from forester is fine.

Oct 12 21:56 
Great! things to change:
1. tiling of the pages: when no page opens, it should the same as when one clicks "view scenery". when one page opens, it dominates the entire container. when two pages open, they become bsp, vertical side is split first. four: equal. 
2. when each page is expanded, there are duplicated parts e.g. 2. writing. but then also "writing" underlined. remove the two additional headers.
3. we should implement the cladogram soon for research topics that are themed like stellaris


22:08:
move all the tabs to the left and for each tab, use a text symbol.
intro: ○

shelves:


Ignore below the line:

- overlooking nadia, sea of blue waters backdrop
- introduction
- I am creating a new version of this website thinking of using nadia secret of blue water in the background, and being able to show AMVs fluidly while having introductions. how does one achieve this? maybe through a "ricing aesthetic": through a bsp tiling view, being able to openn certain pages including intro, research, friends. meanwhile an AMV should always play. there should be a handdrawn anime watercolour texture
- vibes: research paper. or looking at 19th century france through a 90s anime like nadia secret of bluewater
- The AMVs mentioned: linkin park heavy is the crown frieren edit.
possible elements:
- a frosted glassmorphism panel?
- js paper shaders
