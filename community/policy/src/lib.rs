use lilyco_no_std::core::schema::CommandSchema;
use std::cell::RefCell;

thread_local! { static BUF: RefCell<[u8; 16384]> = const { RefCell::new([0;16384]) }; }
#[no_mangle]
pub extern "C" fn buffer() -> *mut u8 {
    BUF.with(|v| v.borrow_mut().as_mut_ptr())
}
#[no_mangle]
pub extern "C" fn validate(kind: u32, size: usize) -> u32 {
    let schema = match kind {
        0 => CommandSchema::new("community.title", 240),
        1 => CommandSchema::new("community.post", 16384),
        2 => CommandSchema::new("community.reply", 3000),
        _ => return 0
    };
    BUF.with(|buf| {
        let b=buf.borrow();
        let Some(s)=b.get(..size).and_then(|s| std::str::from_utf8(s).ok()) else{return 0};
        (schema.validate_input(s).is_ok() && !s.trim().is_empty() &&
        !(kind==0 && s.contains(['\n','\r','\t'])) &&
        !s.chars().any(|c|matches!(c,'\u{202a}'..='\u{202e}'|'\u{2066}'..='\u{2069}'))) as u32
    })
}
