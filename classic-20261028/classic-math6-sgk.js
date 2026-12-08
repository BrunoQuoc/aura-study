import {books,chapters} from "./classic-math6-curriculum.js";
// From the publisher's online table of contents: reader positions, not print page numbers.
const pages = [
 null,5,9,13,15,17,22,25,29,34,38,44,49,57,62,67,70,73,77,83,90,98,103,
 4,9,15,19,22,28,31,35,38,43,48,51,55,58,61,68,73,77,82,89,94,
];
export function sgkReference(number){
 if(!Number.isInteger(number)||number<1||number>43)return null;
 const chapter=chapters.find(c=>number>=c.start&&number<=c.end);
 const url=new URL(books[chapter.volume-1]);url.hash="page="+pages[number];
 return {number,chapter:chapter.roman,volume:chapter.volume,readerPage:pages[number],url:url.href};
}
