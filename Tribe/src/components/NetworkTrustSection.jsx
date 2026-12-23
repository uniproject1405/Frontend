import { ProjectImage } from "./ProjectImage";
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router";
import { Avatar, Box, Button, Typography } from "@mui/material";

import { getExploreProjects } from "../services/exploreService";

const COLORS = {
  navy: "#071739",
  blue: "#3E63A8",
  softBlue: "#EAF1FB",
  border: "#D8E3F0",
  textSoft: "#6E84A3",
  white: "#FFFFFF",
};

const SLOTS = [
  { x: 18, y: 30, size: 74, accent: "#D9B27A" },
  { x: 50, y: 10, size: 64, accent: "#6D8FCB" },
  { x: 82, y: 30, size: 64, accent: "#B8A1D9" },
  { x: 82, y: 70, size: 64, accent: "#D98F86" },
  { x: 50, y: 90, size: 64, accent: "#82B7A5" },
  { x: 18, y: 70, size: 74, accent: "#D5A5C4" },
];

export default function NetworkTrustSection() {
  const [projects, setProjects] = useState([]);
  const [activeId, setActiveId] = useState(null);

  useEffect(() => {
    let active = true;
    getExploreProjects()
      .then((list) => {
        if (active && Array.isArray(list)) setProjects(list);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const nodes = useMemo(() => {
    const byCreator = new Map();
    for (const p of projects) {
      const creatorName = p.creator?.name || p.creator?.username || "عضو Tribe";
      const key = p.creator?.username || creatorName;
      if (!byCreator.has(key)) {
        byCreator.set(key, {
          id: key,
          label: creatorName.split(/\s+/)[0] || creatorName,
          fullName: creatorName,
          items: [],
        });
      }
      byCreator.get(key).items.push(p);
      if (byCreator.size >= SLOTS.length) break;
    }

    return [...byCreator.values()].map((node, index) => ({
      ...node,
      ...SLOTS[index],
    }));
  }, [projects]);

  const connections = useMemo(() => {
    if (nodes.length < 2) return [];
    const edges = [];
    for (let i = 0; i < nodes.length; i++) {
      edges.push([nodes[i].id, nodes[(i + 1) % nodes.length].id]);
    }
    if (nodes.length >= 4) {
      edges.push([nodes[0].id, nodes[2].id], [nodes[1].id, nodes[3].id]);
    }
    return edges;
  }, [nodes]);

  const nodeMap = useMemo(
    () => Object.fromEntries(nodes.map((n) => [n.id, n])),
    [nodes]
  );

  const selectedNode = nodeMap[activeId] || nodes[0] || null;
  const isConnectedToActive = (a, b) => a === activeId || b === activeId;

  return (
    <Box
      component="section"
      sx={{
        mt: 0,
        width: "100%",
        maxWidth: "none",
        mx: 0,
        px: 0,
        pb: 0,
        boxSizing: "border-box",
      }}
    >
      <Box
        sx={{
          border: `1px solid ${COLORS.border}`,
          borderRadius: "28px",
          bgcolor: COLORS.white,
          px: { xs: 2, sm: 3, md: 3.5 },
          py: { xs: 2, md: 2.5 },
        }}
      >
        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: {
              xs: "1fr",
              md: "minmax(0, 1fr) 320px",
            },
            columnGap: { xs: 3, md: 8, lg: 12 },
            rowGap: { xs: 3, md: 4 },
            width: "100%",
            alignItems: "center",
          }}
        >
          {/* graph - left */}
          <Box
            onMouseLeave={() => setActiveId(null)}
            sx={{
              order: { xs: 2, md: 2 },
              position: "relative",
              width: { xs: "min(100%, 290px)", sm: 310, md: 320 },
              aspectRatio: "1 / 1",
              height: "auto",
              minHeight: 0,
              maxWidth: "100%",
              mx: "auto",
              "&:hover": { cursor: "default" },
            }}
          >
            <svg
              viewBox="0 0 100 100"
              preserveAspectRatio="xMidYMid meet"
              style={{
                position: "absolute",
                inset: 0,
                width: "100%",
                height: "100%",
                overflow: "visible",
              }}
            >
              {connections.map(([a, b], index) => {
                const p1 = nodeMap[a];
                const p2 = nodeMap[b];
                if (!p1 || !p2) return null;
                const active = Boolean(activeId) && isConnectedToActive(a, b);
                return (
                  <line
                    key={`${a}-${b}-${index}`}
                    x1={p1.x}
                    y1={p1.y}
                    x2={p2.x}
                    y2={p2.y}
                    stroke={active ? COLORS.blue : "#E2E9F3"}
                    strokeWidth={active ? 0.9 : 0.55}
                    opacity={active ? 1 : 0.75}
                    style={{ transition: "all 220ms ease" }}
                  />
                );
              })}
            </svg>

            {nodes.map((person) => {
              const active = person.id === activeId;
              return (
                <Box
                  key={person.id}
                  onMouseEnter={() => setActiveId(person.id)}
                  onClick={() => setActiveId(person.id)}
                  sx={{
                    position: "absolute",
                    left: `${person.x}%`,
                    top: `${person.y}%`,
                    transform: `translate(-50%, -50%) ${active ? "translateY(-8px)" : "translateY(0)"}`,
                    transition: "transform 220ms ease",
                    textAlign: "center",
                    cursor: "pointer",
                    zIndex: active ? 3 : 2,
                  }}
                >
                  <Avatar
                    sx={{
                      width: active ? person.size * 0.84 : person.size * 0.80,
                      height: active ? person.size * 0.84 : person.size * 0.80,
                      mx: "auto",
                      bgcolor: active ? "#EAF1FB" : "#F7F9FC",
                      border: active ? `2px solid ${COLORS.blue}` : "1px solid #E4EAF3",
                      boxShadow: active
                        ? "0 12px 26px rgba(62, 99, 168, 0.18)"
                        : "0 6px 14px rgba(7, 23, 57, 0.06)",
                      transition: "all 220ms ease",
                      color: COLORS.navy,
                      fontWeight: 800,
                    }}
                  >
                    {person.label.slice(0, 2)}
                  </Avatar>

                  <Box
                    sx={{
                      mt: 1,
                      px: 1.4,
                      py: 0.5,
                      borderRadius: "999px",
                      bgcolor: COLORS.white,
                      border: `1px solid ${COLORS.border}`,
                      display: "inline-block",
                      minWidth: 44,
                    }}
                  >
                    <Typography
                      sx={{
                        fontSize: "13px",
                        fontWeight: active ? 800 : 600,
                        color: active ? COLORS.navy : COLORS.textSoft,
                        transition: "all 220ms ease",
                      }}
                    >
                      {person.label}
                    </Typography>
                  </Box>
                </Box>
              );
            })}
          </Box>

          {/* content - right */}
          <Box
            dir="rtl"
            sx={{
              order: { xs: 1, md: 1 },
              unicodeBidi: "plaintext",
              width: "100%",
              minWidth: 0,
              "& .MuiTypography-root": {
                unicodeBidi: "plaintext",
                width: "100%",
              },
            }}
          >
            <Typography sx={{ color: "#1E4C9A", fontSize: "13px", fontWeight: 800, mb: 1.2 }}>
              شبکه واقعی پروژه‌ها
            </Typography>

            <Typography
              component="h2"
              sx={{
                color: COLORS.navy,
                fontWeight: 900,
                lineHeight: 1.35,
                fontSize: { xs: "27px", sm: "32px", md: "40px" },
                mb: 1.5,
              }}
            >
              اینجا هیچ‌کس
              <br />
              غریبه نیست.
            </Typography>

            <Typography
              sx={{
                maxWidth: 560,
                color: COLORS.textSoft,
                fontSize: { xs: "15px", md: "16px" },
                lineHeight: 1.85,
                mb: 2.5,
              }}
            >
              اعضا و پروژه‌های واقعی فعال در Tribe را روی شبکه ببینید؛ نشانگر را روی هر عضو
              ببرید تا پروژه‌های ثبت‌شده‌اش نمایش داده شود.
            </Typography>

            <Box
              dir="rtl"
              sx={{
                border: `1px solid ${COLORS.border}`,
                borderRadius: "22px",
                bgcolor: "#FCFDFF",
                px: { xs: 2, md: 3 },
                py: { xs: 1.5, md: 1.8 },
              }}
            >
              {selectedNode ? (
                <>
                  <Typography sx={{ color: "#1E4C9A", fontWeight: 800, fontSize: { xs: "18px", md: "20px" }, mb: 1 }}>
                    {selectedNode.fullName}
                  </Typography>
                  {selectedNode.items.slice(0, 3).map((proj) => (
                    <Typography
                      key={proj.id}
                      component={Link}
                      to={`/projects/${proj.id}`}
                      sx={{
                        display: "flex", alignItems: "center", gap: 1.5, py: 1,
                        color: COLORS.navy,
                        textDecoration: "none",
                        fontSize: { xs: "15px", md: "16px" },
                        lineHeight: 1.8,
                        "&:hover": { color: COLORS.navy },
                      }}
                    >
                      <ProjectImage project={proj} src={proj.image} title={proj.title} sx={{ width: 78, height: 55 }} />
                      <span style={{minWidth: 0, overflowWrap: "anywhere"}}>
                        <strong>{proj.title}</strong>
                        <span className="td-tags">{proj.requiredSkills?.slice(0,3).map(s => <bdi key={s}>{s}</bdi>)}</span>
                      </span>
                    </Typography>
                  ))}
                </>
              ) : (
                <Box>
                  <Typography sx={{ color: COLORS.textSoft, fontSize: "15px", mb: 1.5 }}>
                    هنوز پروژه‌ای در پایگاه‌داده ثبت نشده است.
                  </Typography>
                  <Button component={Link} to="/create-project" variant="outlined" size="small">
                    ساخت اولین پروژه
                  </Button>
                </Box>
              )}
            </Box>
          </Box>
        </Box>
      </Box>
    </Box>
  );
}
