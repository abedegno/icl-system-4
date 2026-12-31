export const samples=[`%begin
%integer c,total
total=0
%cycle
  readsymbol(c)
  total=total+c-48 %if 48<=c<=57
  %if c=10 %start
    write(total,1)
    newline
  %finish
%repeat
%endofprogram`,`%begin
%integer c
%cycle
  readsymbol(c)
  %if c=10 %then newline %else write(c,1)
%repeat
%endofprogram`];
