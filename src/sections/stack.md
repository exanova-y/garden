
This site uses geometry clipmaps for terrain generation. Speedtree algorithms is used for trees with two sided leaf lighting. The level of detail follow a discontinuous silouette fall off function. Specular lighting, RGB alpha variation is used for all vegetation. In addition, there are shadow maps, contact shadow, sun and ambient occlusion.

Written parts of the site uses raw HTML, CSS and JS. Posts are written in markdown and displayed using 11ty. Append `.md` at the end of each post to expose the markdown for machine readability. A tree structure borrowed from forester for the woodland skeptic is re-implemented in JS. Each page shows related bookmarks fetched from curius in text-embedding-3-small by cosine similarity, keeping matches > 0.6. The site is hosted on ...
