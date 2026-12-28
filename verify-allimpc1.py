"""Check the public announcement, 2004 wiki link and raw compiler downloads offline."""
import argparse
from email.parser import BytesParser
from email.policy import default
from hashlib import sha256
from pathlib import Path
import re

def check(condition, problem):
    if not condition:
        raise ValueError(problem)

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('mailbox', type=Path)
    parser.add_argument('wiki', type=Path)
    parser.add_argument('sources', nargs='+', type=Path)
    args = parser.parse_args()
    parts = re.split(br'(?m)^From (?=sentto-)', args.mailbox.read_bytes())[1:]
    december = []
    for part in parts:
        msg = BytesParser(policy=default).parsebytes(part.split(b'\n', 1)[1])
        if 'Dec 2002' in str(msg.get('date')):
            december.append(msg)
    check(len(december) == 13, 'Unexpected December mailbox coverage')
    check(all(m.get_content_type() == 'text/plain' and not m.is_multipart()
              and not m.get_filename() for m in december), 'Check MIME parts manually')
    announcement, = [m for m in december if m.get('message-id') ==
                     '<200212201743.gBKHhFeA026295@gtoal.com>']
    body = ' '.join(announcement.get_content().lower().split())
    check(all(s in body for s in ['andrew mckendrick', 'all-imp compiler',
                                  'first tape', '1972']), 'Unexpected announcement')
    print(len(december), 'plain text messages;', announcement['subject'])
    wiki = args.wiki.read_text(encoding='latin1')
    link = 'http://history.dcs.ed.ac.uk/archive/languages/imp/allimpc1.txt'
    check(link in wiki, 'Missing compiler link')
    context = ' '.join(re.sub('<[^>]+>', '', wiki.split(link,1)[1][:600]).split())
    check('written entirely in Imp' in context and '1970 for the ICL 4/75' in context,
          'Check compiler description')
    for f in args.sources:
        data = f.read_bytes()
        check(len(data) == 160260 and sha256(data).hexdigest() ==
              '9055bf56e2ba07bf5aa41d92a0765a97acc68490a887a952b2d08887c5b53cd9',
              f'Unexpected bytes in {f}')
        print(f, 'matches the reference compiler')
    print('These checks identify the published source. They cannot establish a tape serial.')

if __name__ == '__main__':
    main()
